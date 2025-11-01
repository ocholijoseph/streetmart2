import { Queue, QueueEvents, Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config/environment';
import logger from './logger';

// Create Redis connection for BullMQ
const connection = new Redis({
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  password: config.REDIS_PASSWORD,
  maxRetriesPerRequest: null,
});

// Queue names
export enum QueueName {
  WHATSAPP = 'whatsapp',
  ORDERS = 'orders',
  PAYMENTS = 'payments',
  DELIVERIES = 'deliveries',
  INVENTORY = 'inventory',
}

// Base queue configuration
const defaultQueueConfig = {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
};

// Queue factory
export const createQueue = (name: QueueName) => {
  const queue = new Queue(name, defaultQueueConfig);
  
  // Set up queue events
  const events = new QueueEvents(name, { connection });
  
  events.on('completed', ({ jobId }) => {
    logger.info(`Job ${jobId} completed in queue ${name}`);
  });

  events.on('failed', ({ jobId, failedReason }) => {
    logger.error(`Job ${jobId} failed in queue ${name}`, { error: failedReason });
  });

  events.on('error', (error) => {
    logger.error(`Queue ${name} error`, { error });
  });

  return queue;
};

// Worker factory
export const createWorker = (
  name: QueueName,
  processor: (job: Job) => Promise<any>
) => {
  const worker = new Worker(name, processor, defaultQueueConfig);

  worker.on('error', (error) => {
    logger.error(`Worker ${name} error`, { error });
  });

  return worker;
};

// Create queues
export const queues = {
  whatsapp: createQueue(QueueName.WHATSAPP),
  orders: createQueue(QueueName.ORDERS),
  payments: createQueue(QueueName.PAYMENTS),
  deliveries: createQueue(QueueName.DELIVERIES),
  inventory: createQueue(QueueName.INVENTORY),
};

// Export types
export type QueueType = keyof typeof queues;

// Graceful shutdown
process.on('SIGTERM', async () => {
  for (const [name, queue] of Object.entries(queues)) {
    await queue.close();
    logger.info(`Queue ${name} closed`);
  }
  await connection.quit();
});