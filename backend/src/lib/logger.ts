import winston from 'winston';
import { config } from '../config/environment';

// Generate correlation ID for request tracking
export const generateCorrelationId = (): string => {
  return `req-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
};

// Custom format for structured logging with correlation ID
const customFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, correlationId, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level,
      message,
      correlationId,
      ...meta,
    });
  })
);

// Create Winston logger with structured format
export const logger = winston.createLogger({
  level: config.logging.level,
  format: customFormat,
  defaultMeta: {
    service: 'streetmart-backend',
    version: process.env.npm_package_version || '0.1.0',
  },
  transports: [
    // Console transport for development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
        winston.format.printf(({ timestamp, level, message, correlationId, ...meta }) => {
          const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
          return `${timestamp} [${level}]${correlationId ? ` [${correlationId}]` : ''} ${message} ${metaStr}`;
        })
      ),
    }),
  ],
  
  // Handle uncaught exceptions
  ...(config.logging.handleExceptions ? [
    new winston.transports.File({
      filename: 'logs/exceptions.log',
      format: winston.format.json(),
      maxsize: parseInt(config.logging.maxSize, 10),
      maxFiles: parseInt(config.logging.maxFiles, 10),
    }),
  ] : []),
  
  // Handle unhandled promise rejections
  ...(config.logging.handleRejections ? [
    new winston.transports.File({
      filename: 'logs/rejections.log',
      format: winston.format.json(),
      maxsize: parseInt(config.logging.maxSize, 10),
      maxFiles: parseInt(config.logging.maxFiles, 10),
    }),
  ] : []),
});

// Add file transports for production environment
if (config.server.env === 'production') {
  logger.add(
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: winston.format.json(),
      maxsize: parseInt(config.logging.maxSize, 10),
      maxFiles: parseInt(config.logging.maxFiles, 10),
    })
  );
  
  logger.add(
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: winston.format.json(),
      maxsize: parseInt(config.logging.maxSize, 10),
      maxFiles: parseInt(config.logging.maxFiles, 10),
    })
  );
}

// Create a child logger with a specific correlation ID
export const createChildLogger = (correlationId: string, module: string) => {
  return logger.child({
    correlationId,
    module,
  });
};

// Helper function to log HTTP requests
export const logHttpRequest = (
  correlationId: string,
  method: string,
  url: string,
  statusCode: number,
  responseTime: number,
  userAgent?: string,
  ip?: string
): void => {
  const childLogger = createChildLogger(correlationId, 'http');
  
  childLogger.info('HTTP Request', {
    type: 'http_request',
    method,
    url,
    statusCode,
    responseTime,
    userAgent,
    ip,
  });
};

// Helper function to log HTTP responses
export const logHttpResponse = (
  correlationId: string,
  method: string,
  url: string,
  statusCode: number,
  responseTime: number,
  contentLength?: number
): void => {
  const childLogger = createChildLogger(correlationId, 'http');
  
  childLogger.info('HTTP Response', {
    type: 'http_response',
    method,
    url,
    statusCode,
    responseTime,
    contentLength,
  });
};

// Helper function to log database operations
export const logDatabaseOperation = (
  correlationId: string,
  operation: string,
  table: string,
  duration?: number,
  recordCount?: number,
  error?: Error
): void => {
  const childLogger = createChildLogger(correlationId, 'database');
  
  if (error) {
    childLogger.error('Database Operation Failed', {
      type: 'database_error',
      operation,
      table,
      duration,
      recordCount,
      errorMessage: error.message,
      errorStack: error.stack,
    });
  } else {
    childLogger.info('Database Operation', {
      type: 'database_operation',
      operation,
      table,
      duration,
      recordCount,
    });
  }
};

// Helper function to log WhatsApp operations
export const logWhatsAppOperation = (
  correlationId: string,
  operation: string,
  phoneNumber: string,
  messageId?: string,
  templateName?: string,
  error?: Error
): void => {
  const childLogger = createChildLogger(correlationId, 'whatsapp');
  
  if (error) {
    childLogger.error('WhatsApp Operation Failed', {
      type: 'whatsapp_error',
      operation,
      phoneNumber,
      messageId,
      templateName,
      errorMessage: error.message,
      errorStack: error.stack,
    });
  } else {
    childLogger.info('WhatsApp Operation', {
      type: 'whatsapp_operation',
      operation,
      phoneNumber,
      messageId,
      templateName,
    });
  }
};

// Helper function to log queue operations
export const logQueueOperation = (
  correlationId: string,
  queueName: string,
  operation: string,
  jobId?: string,
  data?: any,
  error?: Error
): void => {
  const childLogger = createChildLogger(correlationId, 'queue');
  
  if (error) {
    childLogger.error('Queue Operation Failed', {
      type: 'queue_error',
      queueName,
      operation,
      jobId,
      data,
      errorMessage: error.message,
      errorStack: error.stack,
    });
  } else {
    childLogger.info('Queue Operation', {
      type: 'queue_operation',
      queueName,
      operation,
      jobId,
      data,
    });
  }
};

// Helper function to log security events
export const logSecurityEvent = (
  correlationId: string,
  event: string,
  userId?: string,
  ipAddress?: string,
  userAgent?: string,
  details?: any
): void => {
  const childLogger = createChildLogger(correlationId, 'security');
  
  childLogger.info('Security Event', {
    type: 'security_event',
    event,
    userId,
    ipAddress,
    userAgent,
    details,
  });
};