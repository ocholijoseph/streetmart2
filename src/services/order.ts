import { DataSource, Repository } from 'typeorm';
import { Order } from '../models/order';
import { Product } from '../models/product';
import { Customer } from '../models/customer';
import { Payment } from '../models/payment';
import { getInventoryService } from './inventory';
import { getZoneForLocation } from '../config/zones';
import logger from '../lib/logger';

export enum OrderStatus {
  DRAFT = 'draft',
  PENDING_PAYMENT = 'pending_payment',
  PAYMENT_VERIFIED = 'payment_verified',
  PREPARING = 'preparing',
  READY_FOR_DELIVERY = 'ready_for_delivery',
  IN_DELIVERY = 'in_delivery',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

export interface CreateOrderInput {
  customer_id: string;
  address_id: string;
  items: Array<{
    product_id: string;
    quantity: number;
  }>;
}

export class OrderService {
  private orderRepo: Repository<Order>;
  private productRepo: Repository<Product>;
  private customerRepo: Repository<Customer>;
  private paymentRepo: Repository<Payment>;

  constructor(private dataSource: DataSource) {
    this.orderRepo = dataSource.getRepository(Order);
    this.productRepo = dataSource.getRepository(Product);
    this.customerRepo = dataSource.getRepository(Customer);
    this.paymentRepo = dataSource.getRepository(Payment);
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      // Validate customer and address
      const customer = await this.customerRepo.findOne({
        where: { id: input.customer_id },
        relations: ['addresses'],
      });

      if (!customer) {
        throw new Error('Customer not found');
      }

      const address = customer.addresses?.find(a => a.id === input.address_id);
      if (!address) {
        throw new Error('Address not found');
      }

      // Calculate zone and delivery charge
      const zone = getZoneForLocation(address.latitude, address.longitude);
      if (!zone) {
        throw new Error('Delivery not available in this area');
      }

      // Create order
      const order = new Order();
      order.customer_id = input.customer_id;
      order.address_id = input.address_id;
      order.status = OrderStatus.DRAFT;

      // Process items and calculate totals
      let totalAmount = 0;
      for (const item of input.items) {
        const product = await this.productRepo.findOne({
          where: { id: item.product_id },
        });

        if (!product) {
          throw new Error(`Product not found: ${item.product_id}`);
        }

        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for product: ${product.name}`);
        }

        // Reserve inventory
        await getInventoryService(this.dataSource).reserveStock(
          product.id,
          order.id,
          item.quantity
        );

        totalAmount += product.price * item.quantity;
      }

      // Set order totals
      order.total_amount = totalAmount;
      order.transport_charge = zone.calculateTransportCharge(totalAmount);

      // Save order
      await transactionalEntityManager.save(Order, order);

      // Save order items
      for (const item of input.items) {
        await transactionalEntityManager.save('order_item', {
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          price: (await this.productRepo.findOne({
            where: { id: item.product_id },
          }))?.price,
        });
      }

      return order;
    });
  }

  async getOrder(id: string): Promise<Order | null> {
    return this.orderRepo.findOne({
      where: { id },
      relations: [
        'customer',
        'address',
        'items',
        'items.product',
        'payment',
        'delivery',
      ],
    });
  }

  async updateOrderStatus(
    id: string,
    status: OrderStatus,
    metadata?: any
  ): Promise<Order> {
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      const order = await this.getOrder(id);
      if (!order) {
        throw new Error('Order not found');
      }

      // Validate status transition
      this.validateStatusTransition(order.status, status);

      // Update order
      order.status = status;
      if (metadata) {
        order.metadata = { ...order.metadata, ...metadata };
      }

      await transactionalEntityManager.save(Order, order);
      return order;
    });
  }

  async cancelOrder(id: string, reason: string): Promise<Order> {
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      const order = await this.getOrder(id);
      if (!order) {
        throw new Error('Order not found');
      }

      // Can only cancel orders in certain states
      if (
        ![
          OrderStatus.DRAFT,
          OrderStatus.PENDING_PAYMENT,
        ].includes(order.status)
      ) {
        throw new Error(`Cannot cancel order in status: ${order.status}`);
      }

      // Cancel inventory reservations
      for (const item of order.items) {
        await getInventoryService(this.dataSource).cancelReservation(item.id);
      }

      // Update order status
      order.status = OrderStatus.CANCELLED;
      order.metadata = { ...order.metadata, cancellation_reason: reason };
      await transactionalEntityManager.save(Order, order);

      return order;
    });
  }

  async getOrdersByCustomer(
    customerId: string,
    status?: OrderStatus
  ): Promise<Order[]> {
    const query = this.orderRepo
      .createQueryBuilder('order')
      .where('order.customer_id = :customerId', { customerId })
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('order.payment', 'payment')
      .leftJoinAndSelect('order.delivery', 'delivery')
      .orderBy('order.created_at', 'DESC');

    if (status) {
      query.andWhere('order.status = :status', { status });
    }

    return query.getMany();
  }

  async getActiveOrders(): Promise<Order[]> {
    return this.orderRepo.find({
      where: {
        status: [
          OrderStatus.PAYMENT_VERIFIED,
          OrderStatus.PREPARING,
          OrderStatus.READY_FOR_DELIVERY,
          OrderStatus.IN_DELIVERY,
        ],
      },
      relations: [
        'customer',
        'address',
        'items',
        'items.product',
        'payment',
        'delivery',
      ],
      order: {
        created_at: 'ASC',
      },
    });
  }

  private validateStatusTransition(from: OrderStatus, to: OrderStatus): void {
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.DRAFT]: [OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELLED],
      [OrderStatus.PENDING_PAYMENT]: [
        OrderStatus.PAYMENT_VERIFIED,
        OrderStatus.CANCELLED,
      ],
      [OrderStatus.PAYMENT_VERIFIED]: [OrderStatus.PREPARING],
      [OrderStatus.PREPARING]: [OrderStatus.READY_FOR_DELIVERY],
      [OrderStatus.READY_FOR_DELIVERY]: [OrderStatus.IN_DELIVERY],
      [OrderStatus.IN_DELIVERY]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [],
      [OrderStatus.CANCELLED]: [],
    };

    if (!validTransitions[from]?.includes(to)) {
      throw new Error(
        `Invalid status transition from ${from} to ${to}`
      );
    }
  }
}

// Export singleton instance
let orderService: OrderService | null = null;

export const getOrderService = (dataSource: DataSource): OrderService => {
  if (!orderService) {
    orderService = new OrderService(dataSource);
  }
  return orderService;
};