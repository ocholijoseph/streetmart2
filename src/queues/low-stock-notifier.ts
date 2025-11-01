import { Job } from 'bullmq';
import { QueueName, createWorker } from '../lib/queue';
import { whatsapp } from '../lib/whatsapp';
import { config } from '../config/environment';
import logger from '../lib/logger';

interface LowStockJobData {
  productId: string;
  name: string;
  currentStock: number;
}

// Create worker for low stock notifications
const worker = createWorker(
  QueueName.INVENTORY,
  async (job: Job<LowStockJobData>) => {
    const { name, currentStock } = job.data;

    logger.info('Processing low stock notification', {
      productId: job.data.productId,
      currentStock,
    });

    // Send WhatsApp notification to admin
    await whatsapp.sendMessage({
      to: config.ADMIN_PHONE_NUMBER,
      type: 'text',
      text: {
        body: `⚠️ Low Stock Alert!\nProduct: ${name}\nCurrent Stock: ${currentStock} units`,
      },
    });

    return { processed: true };
  }
);

worker.on('completed', (job) => {
  logger.info('Low stock notification sent', {
    productId: job.data.productId,
  });
});

worker.on('failed', (job, error) => {
  logger.error('Low stock notification failed', {
    productId: job?.data.productId,
    error,
  });
});