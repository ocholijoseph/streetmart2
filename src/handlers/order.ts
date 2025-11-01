import { OrderService } from '../services/order';
import { ProductService } from '../services/product';
import { CustomerService } from '../services/customer';
import { PaymentService } from '../services/payment';
import { formatOrderConfirmation } from '../lib/formatters/order';
import { formatPaymentInstructions } from '../lib/formatters/payment';
import { WhatsAppClient } from '../lib/whatsapp';
import logger from '../lib/logger';
import { DataSource } from 'typeorm';

interface OrderCommandContext {
  customer_id: string;
  whatsapp_number: string;
  items: Array<{
    product_id: string;
    quantity: number;
  }>;
  address_id?: string;
}

export class OrderCommandHandler {
  private orderService: OrderService;
  private productService: ProductService;
  private customerService: CustomerService;
  private paymentService: PaymentService;
  private whatsApp: WhatsAppClient;

  constructor(dataSource: DataSource, whatsApp: WhatsAppClient) {
    this.orderService = new OrderService(dataSource);
    this.productService = new ProductService(dataSource);
    this.customerService = new CustomerService(dataSource);
    this.paymentService = new PaymentService(dataSource);
    this.whatsApp = whatsApp;
  }

  async handleCreateOrder(ctx: OrderCommandContext): Promise<void> {
    try {
      // Validate address if not provided
      if (!ctx.address_id) {
        const customer = await this.customerService.findByWhatsAppNumber(ctx.whatsapp_number);
        if (!customer?.default_address_id) {
          await this.whatsApp.sendText(
            ctx.whatsapp_number,
            'Please set your delivery address first by sending your location.'
          );
          return;
        }
        ctx.address_id = customer.default_address_id;
      }

      // Create order
      const order = await this.orderService.createOrder({
        customer_id: ctx.customer_id,
        address_id: ctx.address_id,
        items: ctx.items,
      });

      // Create payment
      const payment = await this.paymentService.createPayment({
        order_id: order.id,
        amount_cents: order.total_cents,
      });

      // Send order confirmation
      await this.whatsApp.sendText(
        ctx.whatsapp_number,
        formatOrderConfirmation(order)
      );

      // Send payment instructions
      await this.whatsApp.sendText(
        ctx.whatsapp_number,
        formatPaymentInstructions(payment)
      );

      logger.info('Order created successfully', {
        orderId: order.id,
        paymentId: payment.id,
        customerId: ctx.customer_id,
      });
    } catch (error) {
      logger.error('Error handling order creation', { error, context: ctx });
      
      // Send error message to customer
      await this.whatsApp.sendText(
        ctx.whatsapp_number,
        'Sorry, there was an error creating your order. Please try again in a few minutes.'
      );

      throw error;
    }
  }

  async handleCancelOrder(customerId: string, whatsappNumber: string, orderId: string): Promise<void> {
    try {
      // Validate the order belongs to the customer
      const order = await this.orderService.getOrder(orderId);
      if (!order || order.customer_id !== customerId) {
        await this.whatsApp.sendText(
          whatsappNumber,
          'Sorry, we could not find this order.'
        );
        return;
      }

      // Cancel the order
      await this.orderService.cancelOrder(orderId, 'Cancelled by customer');

      // Send confirmation
      await this.whatsApp.sendText(
        whatsappNumber,
        'Your order has been cancelled.'
      );

      logger.info('Order cancelled successfully', {
        orderId,
        customerId,
      });
    } catch (error) {
      logger.error('Error handling order cancellation', {
        error,
        orderId,
        customerId,
      });

      // Send error message to customer
      await this.whatsApp.sendText(
        whatsappNumber,
        'Sorry, there was an error cancelling your order. Please try again in a few minutes.'
      );

      throw error;
    }
  }
}