import Redis from 'ioredis';
import { config } from './environment';

// Redis options for caching
const redisOptions = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  db: config.redis.db,
  lazyConnect: config.redis.lazyConnect,
  keepAlive: config.redis.keepAlive,
  family: config.redis.family,
  // Enable key prefixing for better organization
  keyPrefix: 'streetmart:',
  // Connection timeout in milliseconds
  connectTimeout: 10000,
  // Command timeout in milliseconds
  commandTimeout: 5000,
  // Maximum retry attempts per request
  maxRetriesPerRequest: config.redis.maxRetriesPerRequest,
  // Retry delay on cluster failover
  retryDelayOnFailover: config.redis.retryDelayOnFailover,
};

// Create Redis client for caching
export const redisClient = new Redis(redisOptions);

// Create Redis client for queues (separate connection with different key prefix)
export const redisQueueClient = new Redis({
  ...redisOptions,
  keyPrefix: 'streetmart:queue:',
});

// Initialize Redis connections
export const initializeRedis = async (): Promise<void> => {
  try {
    // Test connection with ping
    await redisClient.ping();
    console.log('Redis connection established successfully');
    
    // Test queue connection
    await redisQueueClient.ping();
    console.log('Redis queue connection established successfully');
  } catch (error) {
    console.error('Error during Redis initialization:', error);
    throw error;
  }
};

// Close Redis connections
export const closeRedis = async (): Promise<void> => {
  try {
    await redisClient.quit();
    await redisQueueClient.quit();
    console.log('Redis connections closed');
  } catch (error) {
    console.error('Error during Redis closure:', error);
    throw error;
  }
};

// Utility functions for caching
export const cacheSet = async (key: string, value: string, ttl?: number): Promise<void> => {
  try {
    if (ttl) {
      await redisClient.setex(key, ttl, value);
    } else {
      await redisClient.set(key, value);
    }
  } catch (error) {
    console.error(`Error setting cache key ${key}:`, error);
    throw error;
  }
};

export const cacheGet = async (key: string): Promise<string | null> => {
  try {
    return await redisClient.get(key);
  } catch (error) {
    console.error(`Error getting cache key ${key}:`, error);
    throw error;
  }
};

export const cacheDel = async (key: string): Promise<void> => {
  try {
    await redisClient.del(key);
  } catch (error) {
    console.error(`Error deleting cache key ${key}:`, error);
    throw error;
  }
};

export const cacheExists = async (key: string): Promise<boolean> => {
  try {
    const result = await redisClient.exists(key);
    return result === 1;
  } catch (error) {
    console.error(`Error checking cache key ${key}:`, error);
    throw error;
  }
};