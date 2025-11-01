import { DataSource, Repository } from 'typeorm';
import { Delivery, DeliveryStatus } from '../models/delivery';
import { Order, OrderStatus } from '../models/order';
import { Address } from '../models/address';
import { calculateETA } from '../lib/eta';
import logger from '../lib/logger';

export interface CreateDeliveryInput {
  order_id: string;
  zone_id: string;
}

export interface AssignDeliveryInput {
  delivery_id: string;
  driver_id: string;
}

export class DeliveryService {
  private readonly deliveryRepo: Repository<Delivery>;
  private readonly orderRepo: Repository<Order>;

  constructor(private readonly dataSource: DataSource) {
    this.deliveryRepo = dataSource.getRepository(Delivery);
    this.orderRepo = dataSource.getRepository(Order);
  }

  async createDelivery(input: CreateDeliveryInput): Promise<Delivery> {
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      try {
        // Validate order exists and is ready for delivery
        const order = await this.orderRepo.findOne({
          where: { id: input.order_id },
          relations: ['address'],
        });

        if (!order) {
          throw new Error('Order not found');
        }

        if (order.status !== OrderStatus.READY_FOR_DELIVERY) {
          throw new Error(`Order not ready for delivery. Status: ${order.status}`);
        }

        // Calculate estimated delivery time
        const eta = await calculateETA(order.address, input.zone_id);

        // Create delivery
        const delivery = new Delivery();
        delivery.order_id = input.order_id;
        delivery.zone_id = input.zone_id;
        delivery.status = DeliveryStatus.ASSIGNED;
        delivery.eta = eta;

        const savedDelivery = await transactionalEntityManager.save(Delivery, delivery);

        // Update order status
        await transactionalEntityManager.update(
          Order,
          { id: order.id },
          { status: OrderStatus.IN_DELIVERY }
        );

        return savedDelivery;
      } catch (error) {
        logger.error('Error creating delivery', { error, input });
        throw error;
      }
    });
  }

  async assignDriver(input: AssignDeliveryInput): Promise<Delivery> {
    try {
      const delivery = await this.deliveryRepo.findOne({
        where: { id: input.delivery_id },
      });

      if (!delivery) {
        throw new Error('Delivery not found');
      }

      delivery.driver_id = input.driver_id;
      delivery.status = DeliveryStatus.ENROUTE;

      return await this.deliveryRepo.save(delivery);
    } catch (error) {
      logger.error('Error assigning driver', { error, input });
      throw error;
    }
  }

  async updateDeliveryStatus(
    id: string,
    status: DeliveryStatus,
    metadata?: any
  ): Promise<Delivery> {
    try {
      const delivery = await this.deliveryRepo.findOne({
        where: { id },
        relations: ['order'],
      });

      if (!delivery) {
        throw new Error('Delivery not found');
      }

      // Validate status transition
      this.validateStatusTransition(delivery.status, status);

      // Update delivery
      delivery.status = status;
      if (metadata) {
        delivery.metadata = { ...delivery.metadata, ...metadata };
      }

      if (status === DeliveryStatus.DELIVERED) {
        await this.orderRepo.update(
          { id: delivery.order_id },
          { status: OrderStatus.DELIVERED }
        );
      }

      return await this.deliveryRepo.save(delivery);
    } catch (error) {
      logger.error('Error updating delivery status', { error, deliveryId: id });
      throw error;
    }
  }

  async getDelivery(id: string): Promise<Delivery | null> {
    try {
      return await this.deliveryRepo.findOne({
        where: { id },
        relations: ['order', 'order.customer', 'order.address'],
      });
    } catch (error) {
      logger.error('Error getting delivery', { error, deliveryId: id });
      throw error;
    }
  }

  async getActiveDeliveriesInZone(zone_id: string): Promise<Delivery[]> {
    try {
      return await this.deliveryRepo.find({
        where: {
          zone_id,
          status: [
            DeliveryStatus.ASSIGNED,
            DeliveryStatus.ENROUTE,
            DeliveryStatus.ARRIVING,
          ],
        },
        relations: ['order', 'order.customer', 'order.address'],
        order: { created_at: 'ASC' },
      });
    } catch (error) {
      logger.error('Error getting active deliveries', { error, zone_id });
      throw error;
    }
  }

  private validateStatusTransition(
    from: DeliveryStatus,
    to: DeliveryStatus
  ): void {
    const validTransitions: Record<DeliveryStatus, DeliveryStatus[]> = {
      [DeliveryStatus.ASSIGNED]: [DeliveryStatus.ENROUTE],
      [DeliveryStatus.ENROUTE]: [DeliveryStatus.ARRIVING, DeliveryStatus.FAILED],
      [DeliveryStatus.ARRIVING]: [DeliveryStatus.DELIVERED, DeliveryStatus.FAILED],
      [DeliveryStatus.DELIVERED]: [],
      [DeliveryStatus.FAILED]: [],
    };

    if (!validTransitions[from]?.includes(to)) {
      throw new Error(
        `Invalid status transition from ${from} to ${to}`
      );
    }
  }
}