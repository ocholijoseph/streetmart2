import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  name: string;
  synchronize: boolean;
  logging: boolean;
  ssl: boolean;
  maxConnections: number;
  idleTimeout: number;
  connectionTimeout: number;
}

interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
  maxRetriesPerRequest: number;
  retryDelayOnFailover: number;
  lazyConnect: boolean;
  keepAlive: number;
  family: 4 | 6;
}

interface ServerConfig {
  port: number;
  host: string;
  env: string;
}

interface WhatsAppConfig {
  apiToken: string;
  phoneNumberId: string;
  webhookVerifyToken: string;
  baseUrl: string;
  version: string;
}

interface SecurityConfig {
  jwtSecret: string;
  jwtExpiration: string;
  bcryptRounds: number;
  encryptionKey: string;
}

interface LoggingConfig {
  level: string;
  format: string;
  datePattern: string;
  handleExceptions: boolean;
  handleRejections: boolean;
  maxSize: string;
  maxFiles: string;
  rotationDatePattern: string;
}

interface MetricsConfig {
  enabled: boolean;
  port: number;
  path: string;
  prefix: string;
  defaultLabels: Record<string, string>;
}

interface RateLimitConfig {
  windowMs: number;
  max: number;
  standardHeaders: boolean;
  legacyHeaders: boolean;
  skipSuccessfulRequests: boolean;
}

// Parse environment variables with defaults
export const config = {
  server: {
    port: parseInt(process.env.PORT || '3001', 10),
    host: process.env.HOST || '0.0.0.0',
    env: process.env.NODE_ENV || 'development',
  } as ServerConfig,

  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'streetmart',
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
    ssl: process.env.DB_SSL === 'true',
    maxConnections: parseInt(process.env.DB_MAX_CONNECTIONS || '20', 10),
    idleTimeout: parseInt(process.env.DB_IDLE_TIMEOUT || '30000', 10),
    connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '10000', 10),
  } as DatabaseConfig,

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
    maxRetriesPerRequest: parseInt(process.env.REDIS_MAX_RETRIES || '3', 10),
    retryDelayOnFailover: parseInt(process.env.REDIS_RETRY_DELAY || '100', 10),
    lazyConnect: true,
    keepAlive: 30000,
    family: 4 as 4 | 6,
  } as RedisConfig,

  whatsapp: {
    apiToken: process.env.WHATSAPP_API_TOKEN || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '',
    baseUrl: process.env.WHATSAPP_BASE_URL || 'https://graph.facebook.com',
    version: process.env.WHATSAPP_VERSION || 'v18.0',
  } as WhatsAppConfig,

  security: {
    jwtSecret: process.env.JWT_SECRET || 'your-secret-key',
    jwtExpiration: process.env.JWT_EXPIRATION || '24h',
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
    encryptionKey: process.env.ENCRYPTION_KEY || 'your-encryption-key',
  } as SecurityConfig,

  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
    datePattern: process.env.LOG_DATE_PATTERN || 'YYYY-MM-DD HH:mm:ss',
    handleExceptions: process.env.LOG_HANDLE_EXCEPTIONS === 'true',
    handleRejections: process.env.LOG_HANDLE_REJECTIONS === 'true',
    maxSize: process.env.LOG_MAX_SIZE || '20m',
    maxFiles: process.env.LOG_MAX_FILES || '14d',
    datePattern: process.env.LOG_DATE_PATTERN || 'YYYY-MM-DD',
  } as LoggingConfig,

  metrics: {
    enabled: process.env.METRICS_ENABLED === 'true',
    port: parseInt(process.env.METRICS_PORT || '9090', 10),
    path: process.env.METRICS_PATH || '/metrics',
    prefix: process.env.METRICS_PREFIX || 'streetmart_',
    defaultLabels: {
      app: 'streetmart-backend',
      version: process.env.npm_package_version || '0.1.0',
    },
  } as MetricsConfig,

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10), // 1 minute
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
  } as RateLimitConfig,
};

// Validation function
export const validateConfig = (): void => {
  const requiredEnvVars = [
    'DB_PASSWORD',
    'JWT_SECRET',
    'ENCRYPTION_KEY',
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  if (config.server.env === 'production') {
    const productionRequiredVars = [
      'WHATSAPP_API_TOKEN',
      'WHATSAPP_PHONE_NUMBER_ID',
      'WHATSAPP_WEBHOOK_VERIFY_TOKEN',
    ];

    const missingProductionVars = productionRequiredVars.filter(varName => !process.env[varName]);

    if (missingProductionVars.length > 0) {
      throw new Error(`Missing required production environment variables: ${missingProductionVars.join(', ')}`);
    }
  }
};