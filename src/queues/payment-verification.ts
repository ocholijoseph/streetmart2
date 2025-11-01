import { Job, Queue, Worker } from 'bullmq';
import { DataSource } from 'typeorm';
import { PaymentService } from '../services/payment';
import { OrderService } from '../services/order';
import { WhatsAppClient } from '../lib/whatsapp';
import { formatOrder } from '../lib/formatters/order';
import logger from '../lib/logger';
import { AppDataSource } from '../../typeorm.config';

interface PaymentVerificationJob {
  payment_id: string;
  reference_code: string;
  bank_transaction_id: string;
  receipt_image_url?: string;
}

export class PaymentVerificationProcessor {
  private readonly queue: Queue;
  private readonly worker: Worker;
  private readonly paymentService: PaymentService;
  private readonly orderService: OrderService;
  private readonly whatsApp: WhatsAppClient;
  private readonly dataSource: DataSource;

  constructor() {
    this.dataSource = AppDataSource;
    this.paymentService = new PaymentService(this.dataSource);
    this.orderService = new OrderService(this.dataSource);
    this.whatsApp = new WhatsAppClient();

    this.queue = new Queue('payment-verification', {
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    });

    this.worker = new Worker(
      'payment-verification',
      async (job: Job) => this.processPayment(job.data),
      {
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379'),
        },
      }
    );

    this.worker.on('failed', (job: Job | undefined, error: Error) => {
      if (job) {
        logger.error('Payment verification job failed', {
          jobId: job.id,
          error,
          data: job.data,
        });
      }
    });

    this.worker.on('completed', (job: Job) => {
      logger.info('Payment verification job completed', {
        jobId: job.id,
        data: job.data,
      });
    });
  }

  async addVerificationJob(data: PaymentVerificationJob): Promise<Job> {
    return this.queue.add('verify-payment', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
    });
  }

  private async processPayment(data: PaymentVerificationJob): Promise<void> {
    try {
      // Verify payment
      const payment = await this.paymentService.verifyPayment({
        payment_id: data.payment_id,
        reference_code: data.reference_code,
        bank_transaction_id: data.bank_transaction_id,
        receipt_image_url: data.receipt_image_url,
      });

      // Update order status
      const order = await this.orderService.updateOrderStatus(
        payment.order_id,
        'PAYMENT_VERIFIED'
      );

      // Get customer WhatsApp number
      const customer = order.customer;
      if (!customer?.whatsapp_number) {
        throw new Error('Customer WhatsApp number not found');
      }

      // Send confirmation message
      await this.whatsApp.sendText(
        customer.whatsapp_number,
        `✅ Payment received for Order #${order.order_number}! Your order is now being prepared.\n\n${formatOrder(order)}`
      );

      logger.info('Payment verified and order updated', {
        paymentId: payment.id,
        orderId: order.id,
        customerId: customer.id,
      });
    } catch (error) {
      logger.error('Error processing payment verification', {
        error,
        data,
      });
      throw error;
    }
  }

  async shutdown(): Promise<void> {
    await this.queue.close();
    await this.worker.close();
  }
}