import promClient from 'prom-client';
import { getConnection } from 'typeorm';
import { config } from '../config/environment';
import redis from '../config/redis';
import logger from './logger';

// Create health metrics
const healthGauge = new promClient.Gauge({
  name: 'system_health_status',
  help: 'System health status by component (1 = healthy, 0 = unhealthy)',
  labelNames: ['component'],
});

const lastCheckGauge = new promClient.Gauge({
  name: 'system_health_last_check',
  help: 'Timestamp of last health check by component',
  labelNames: ['component'],
});

// Health check functions
const checkDatabase = async () => {
  try {
    await getConnection().query('SELECT 1');
    return true;
  } catch (error) {
    logger.error('Database health check failed', { error });
    return false;
  }
};

const checkRedis = async () => {
  try {
    await redis.ping();
    return true;
  } catch (error) {
    logger.error('Redis health check failed', { error });
    return false;
  }
};

const checkWhatsApp = async () => {
  try {
    // TODO: Implement WhatsApp API health check
    // For MVP, we'll just check if we have the required credentials
    return Boolean(config.WHATSAPP_API_TOKEN && config.WHATSAPP_PHONE_NUMBER_ID);
  } catch (error) {
    logger.error('WhatsApp health check failed', { error });
    return false;
  }
};

// Update health metrics
export const updateHealthMetrics = async () => {
  const timestamp = Date.now() / 1000;
  
  // Check database
  const dbHealthy = await checkDatabase();
  healthGauge.set({ component: 'database' }, dbHealthy ? 1 : 0);
  lastCheckGauge.set({ component: 'database' }, timestamp);

  // Check Redis
  const redisHealthy = await checkRedis();
  healthGauge.set({ component: 'redis' }, redisHealthy ? 1 : 0);
  lastCheckGauge.set({ component: 'redis' }, timestamp);

  // Check WhatsApp
  const whatsappHealthy = await checkWhatsApp();
  healthGauge.set({ component: 'whatsapp' }, whatsappHealthy ? 1 : 0);
  lastCheckGauge.set({ component: 'whatsapp' }, timestamp);

  // Log overall health status
  logger.info('Health check completed', {
    database: dbHealthy,
    redis: redisHealthy,
    whatsapp: whatsappHealthy,
  });

  return {
    healthy: dbHealthy && redisHealthy && whatsappHealthy,
    components: {
      database: dbHealthy,
      redis: redisHealthy,
      whatsapp: whatsappHealthy,
    },
    timestamp,
  };
};

// Health check endpoint
export const healthEndpoint = async (req: any, res: any) => {
  try {
    const health = await updateHealthMetrics();
    res.json(health);
  } catch (error) {
    logger.error('Health check failed', { error });
    res.status(500).json({
      healthy: false,
      error: 'Health check failed',
    });
  }
};

// Start periodic health checks (every minute)
setInterval(updateHealthMetrics, 60000);

// Run initial health check
updateHealthMetrics().catch(error => {
  logger.error('Initial health check failed', { error });
});