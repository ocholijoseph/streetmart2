import { Router } from 'express';
import { DataSource } from 'typeorm';
import { Redis } from 'ioredis';
import { collectDefaultMetrics, Registry } from 'prom-client';
import logger from '../lib/logger';

const router = Router();
const registry = new Registry();
collectDefaultMetrics({ register: registry });

interface HealthStatus {
  status: 'ok' | 'error';
  database: boolean;
  redis: boolean;
  version: string;
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
}

router.get(
  '/health',
  async (req, res) => {
    try {
      const dataSource: DataSource = req.app.locals.dataSource;
      const redis: Redis = req.app.locals.redis;

      // Check database connection
      const dbConnected = dataSource.isInitialized;
      let dbStatus = false;
      if (dbConnected) {
        try {
          await dataSource.query('SELECT 1');
          dbStatus = true;
        } catch (error) {
          logger.error('Database health check failed', { error });
        }
      }

      // Check Redis connection
      let redisStatus = false;
      try {
        await redis.ping();
        redisStatus = true;
      } catch (error) {
        logger.error('Redis health check failed', { error });
      }

      // Get memory usage
      const memUsage = process.memoryUsage();
      const memory = {
        used: Math.round(memUsage.heapUsed / 1024 / 1024),
        total: Math.round(memUsage.heapTotal / 1024 / 1024),
        percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100),
      };

      const health: HealthStatus = {
        status: dbStatus && redisStatus ? 'ok' : 'error',
        database: dbStatus,
        redis: redisStatus,
        version: process.env.npm_package_version || '0.1.0',
        uptime: process.uptime(),
        memory,
      };

      // Get Prometheus metrics
      const metrics = await registry.getMetricsAsJSON();

      // Return full health check response
      res.json({
        ...health,
        metrics,
      });
    } catch (error) {
      logger.error('Health check failed', { error });
      res.status(500).json({
        status: 'error',
        error: 'Health check failed',
      });
    }
  }
);

export default router;