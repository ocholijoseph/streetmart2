import promClient from 'prom-client';
import promBundle from 'express-prom-bundle';
import { config } from '../config/environment';
import logger from './logger';

// Create a Registry
const register = new promClient.Registry();

// Add a default label which is added to all metrics
register.setDefaultLabels({
  app: 'streetmart-whatsapp-mvp',
  environment: config.NODE_ENV,
});

// Enable the collection of default metrics
promClient.collectDefaultMetrics({ register });

// Custom metrics
export const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'path', 'status'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
  registers: [register],
});

export const whatsappMessageCounter = new promClient.Counter({
  name: 'whatsapp_messages_total',
  help: 'Total number of WhatsApp messages processed',
  labelNames: ['type', 'status'],
  registers: [register],
});

export const orderCounter = new promClient.Counter({
  name: 'orders_total',
  help: 'Total number of orders processed',
  labelNames: ['status'],
  registers: [register],
});

export const paymentVerificationDuration = new promClient.Histogram({
  name: 'payment_verification_duration_seconds',
  help: 'Duration of payment verification in seconds',
  labelNames: ['status'],
  buckets: [1, 2, 3, 5, 8, 13, 21, 34],
  registers: [register],
});

export const deliveryDuration = new promClient.Histogram({
  name: 'delivery_duration_minutes',
  help: 'Duration of deliveries in minutes',
  labelNames: ['zone'],
  buckets: [5, 10, 15, 20, 25, 30, 45, 60],
  registers: [register],
});

// Express middleware
export const metricsMiddleware = promBundle({
  includeMethod: true,
  includePath: true,
  promClient: { register },
});

// Metrics endpoint for scraping
export const metricsEndpoint = async (req: any, res: any) => {
  try {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (err) {
    logger.error('Error generating metrics', { error: err });
    res.status(500).end();
  }
};

export default register;