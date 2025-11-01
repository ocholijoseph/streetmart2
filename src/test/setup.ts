// Jest setup file
import { config } from '../config/environment';

// Set test environment
process.env.NODE_ENV = 'test';

// Override config values for testing
Object.assign(config, {
  DB_NAME: 'streetmart_test',
  REDIS_PREFIX: 'test:',
});

// Global test cleanup
afterAll(async () => {
  // Cleanup database
  const pool = (await import('../config/database')).default;
  await pool.end();
  
  // Cleanup Redis
  const redis = (await import('../config/redis')).default;
  await redis.quit();
});