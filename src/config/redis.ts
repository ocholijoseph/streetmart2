import Redis from 'ioredis';
import { config } from './environment';

// Redis connection configuration
const redisConfig = {
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  password: config.REDIS_PASSWORD,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
};

// Create Redis client
const redis = new Redis(redisConfig);

// Error handling
redis.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

// Connection success
redis.on('connect', () => {
  console.log('Connected to Redis');
});

// Export the Redis client instance
export default redis;