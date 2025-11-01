import { Worker, Queue, Job, ConnectionOptions } from 'bullmq';
import { redisQueueClient } from '../config/redis';
import { logger, logQueueOperation, generateCorrelationId } from './logger';

// Queue connection options
const connectionOptions: ConnectionOptions = {
  redis: redisQueueClient,
};

// Queue names
export const QUEUE_NAMES = {
  PAYMENT_VERIFICATION: 'payment-verification',
  DELIVERY_NOTIFICATIONS: 'delivery-notifications',
  LOW_STOCK_NOTIFICATIONS: 'low-stock-notifications',
  WHATSAPP_OUTBOUND: 'whatsapp-outbound',
} as const;

// Create queue instances
export const createQueue = <T = any>(name: string): Queue<T> => {
  return new Queue<T>(name, {
    connection: connectionOptions,
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 100,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
  });
};

// Create worker instances
export const createWorker = <T = any>(
  name: string,
  processor: (job: Job<T>) => Promise<void>,
  options?: { concurrency?: number }
): Worker<T> => {
  const correlationId = generateCorrelationId();
  
  logQueueOperation(correlationId, name, 'worker_created', undefined, {
    concurrency: options?.concurrency || 1,
  });
  
  return new Worker<T>(
    name,
    async (job: Job<T>) => {
      const jobCorrelationId = generateCorrelationId();
      
      logQueueOperation(jobCorrelationId, name, 'job_started', job.id, {
        data: job.data,
        name: job.name,
      });
      
      try {
        await processor(job);
        
        logQueueOperation(jobCorrelationId, name, 'job_completed', job.id);
      } catch (error) {
        logQueueOperation(jobCorrelationId, name, 'job_failed', job.id, {
          error: error instanceof Error ? error : new Error(String(error)),
        });
        
        throw error;
      }
    },
    {
      connection: connectionOptions,
      concurrency: options?.concurrency || 1,
    }
  );
};

// Create queue scheduler for delayed jobs
export const createScheduler = (): any => {
  const correlationId = generateCorrelationId();
  
  logQueueOperation(correlationId, 'scheduler', 'created');
  
  // In BullMQ v5, QueueScheduler is part of Queue
  const queue = createQueue(QUEUE_NAMES.WHATSAPP_OUTBOUND);
  return queue;
};

// Add job to queue with options
export const addJob = async <T = any>(
  queueName: string,
  data: T,
  options?: {
    delay?: number;
    priority?: number;
    repeat?: any;
  }
): Promise<Job<T>> => {
  const correlationId = generateCorrelationId();
  const queue = createQueue<T>(queueName);
  
  logQueueOperation(correlationId, queueName, 'job_added', undefined, {
    data,
    options,
  });
  
  return queue.add(data, options);
};

// Get job by ID
export const getJob = async <T = any>(
  queueName: string,
  jobId: string
): Promise<Job<T> | undefined> => {
  const correlationId = generateCorrelationId();
  const queue = createQueue<T>(queueName);
  
  logQueueOperation(correlationId, queueName, 'job_requested', undefined, {
    jobId,
  });
  
  try {
    return await queue.getJob(jobId);
  } catch (error) {
    logQueueOperation(correlationId, queueName, 'job_fetch_failed', undefined, {
      jobId,
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    return undefined;
  }
};

// Get queue counts
export const getQueueCounts = async (queueName: string): Promise<{
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}> => {
  const correlationId = generateCorrelationId();
  const queue = createQueue(queueName);
  
  logQueueOperation(correlationId, queueName, 'counts_requested');
  
  try {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaiting(),
      queue.getActive(),
      queue.getCompleted(),
      queue.getFailed(),
      queue.getDelayed(),
    ]);
    
    logQueueOperation(correlationId, queueName, 'counts_retrieved', undefined, {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    });
    
    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  } catch (error) {
    logQueueOperation(correlationId, queueName, 'counts_fetch_failed', undefined, {
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    throw error;
  }
};

// Clean queue
export const cleanQueue = async (
  queueName: string,
  grace = 0
): Promise<void> => {
  const correlationId = generateCorrelationId();
  const queue = createQueue(queueName);
  
  logQueueOperation(correlationId, queueName, 'clean_requested', undefined, {
    grace,
  });
  
  try {
    await queue.clean(grace, 0);
    await queue.clean(grace, 1);
    
    logQueueOperation(correlationId, queueName, 'clean_completed');
  } catch (error) {
    logQueueOperation(correlationId, queueName, 'clean_failed', undefined, {
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    throw error;
  }
};

// Pause queue
export const pauseQueue = async (queueName: string): Promise<void> => {
  const correlationId = generateCorrelationId();
  const queue = createQueue(queueName);
  
  logQueueOperation(correlationId, queueName, 'pause_requested');
  
  try {
    await queue.pause();
    
    logQueueOperation(correlationId, queueName, 'pause_completed');
  } catch (error) {
    logQueueOperation(correlationId, queueName, 'pause_failed', undefined, {
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    throw error;
  }
};

// Resume queue
export const resumeQueue = async (queueName: string): Promise<void> => {
  const correlationId = generateCorrelationId();
  const queue = createQueue(queueName);
  
  logQueueOperation(correlationId, queueName, 'resume_requested');
  
  try {
    await queue.resume();
    
    logQueueOperation(correlationId, queueName, 'resume_completed');
  } catch (error) {
    logQueueOperation(correlationId, queueName, 'resume_failed', undefined, {
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    throw error;
  }
};

// Close queue
export const closeQueue = async (queueName: string): Promise<void> => {
  const correlationId = generateCorrelationId();
  const queue = createQueue(queueName);
  
  logQueueOperation(correlationId, queueName, 'close_requested');
  
  try {
    await queue.close();
    
    logQueueOperation(correlationId, queueName, 'close_completed');
  } catch (error) {
    logQueueOperation(correlationId, queueName, 'close_failed', undefined, {
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    throw error;
  }
};

// Close worker
export const closeWorker = async (worker: Worker): Promise<void> => {
  const correlationId = generateCorrelationId();
  
  logQueueOperation(correlationId, 'worker', 'close_requested', undefined, {
    workerName: worker.name,
  });
  
  try {
    await worker.close();
    
    logQueueOperation(correlationId, 'worker', 'close_completed', undefined, {
      workerName: worker.name,
    });
  } catch (error) {
    logQueueOperation(correlationId, 'worker', 'close_failed', undefined, {
      workerName: worker.name,
      error: error instanceof Error ? error : new Error(String(error)),
    });
    
    throw error;
  }
};