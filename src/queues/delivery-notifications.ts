import { Queue, Worker, Job } from 'bullmq';
import { DeliveryService } from '../services/delivery';
import { WhatsAppClient } from '../lib/whatsapp';
import { formatDeliveryStatus } from '../lib/formatters/delivery';
import { AppDataSource } from '../../typeorm.config';
import logger from '../lib/logger';

interface DeliveryUpdateNotification {
  delivery_id: string;
  order_id: string;
  whatsapp_number: string;
  status: string;
  eta?: Date;
  metadata?: Record<string, any>;
}

export class DeliveryNotificationProcessor {
  private readonly queue: Queue;
  private readonly worker: Worker;
  private readonly deliveryService: DeliveryService;
  private readonly whatsApp: WhatsAppClient;

  constructor() {
    this.deliveryService = new DeliveryService(AppDataSource);
    this.whatsApp = new WhatsAppClient();

    this.queue = new Queue('delivery-notifications', {
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    });

    this.worker = new Worker(
      'delivery-notifications',
      async (job: Job) => this.processNotification(job.data),
      {
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379'),
        },
      }
    );

    this.worker.on('failed', (job: Job | undefined, error: Error) => {
      if (job) {
        logger.error('Delivery notification job failed', {
          jobId: job.id,
          error,
          data: job.data,
        });
      }
    });

    this.worker.on('completed', (job: Job) => {
      logger.info('Delivery notification job completed', {
        jobId: job.id,
        data: job.data,
      });
    });
  }

  async addNotification(data: DeliveryUpdateNotification): Promise<Job> {
    return this.queue.add('send-notification', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
    });
  }

  private async processNotification(data: DeliveryUpdateNotification): Promise<void> {
    try {
      // Update delivery status
      await this.deliveryService.updateDeliveryStatus(
        data.delivery_id,
        data.status as any,
        data.metadata
      );

      // Get latest delivery info
      const delivery = await this.deliveryService.getDelivery(data.delivery_id);
      if (!delivery) {
        throw new Error('Delivery not found after update');
      }

      // Send notification
      await this.whatsApp.sendText(
        data.whatsapp_number,
        formatDeliveryStatus(delivery)
      );

      logger.info('Delivery notification sent', {
        deliveryId: data.delivery_id,
        status: data.status,
        whatsappNumber: data.whatsapp_number,
      });
    } catch (error) {
      logger.error('Error processing delivery notification', {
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