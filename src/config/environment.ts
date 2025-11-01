// Load environment variables from .env file
import { config as dotenvConfig } from 'dotenv';
dotenvConfig();

export const config = {
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Database
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD || 'postgres',
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT || '5432', 10),
  DB_NAME: process.env.DB_NAME || 'streetmart',
  
  // Redis
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: parseInt(process.env.REDIS_PORT || '6379', 10),
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || '',
  
  // Server
  PORT: parseInt(process.env.PORT || '3002', 10),
  HOST: process.env.HOST || 'localhost',
  
  // WhatsApp API
  WHATSAPP_API_TOKEN: process.env.WHATSAPP_API_TOKEN || '',
  WHATSAPP_API_URL: process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v17.0',
  WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  
  // Security
  JWT_SECRET: process.env.JWT_SECRET || 'your-secret-key',
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || 'your-encryption-key',
  
  // Monitoring
  SENTRY_DSN: process.env.SENTRY_DSN || '',
  PROMETHEUS_PORT: parseInt(process.env.PROMETHEUS_PORT || '9091', 10),
};