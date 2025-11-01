import { Request, Response, NextFunction } from 'express';
import logger from '../lib/logger';

// Generic validation middleware
export const validateRequest = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const { error } = schema.validate(req.body);
      if (error) {
        const errorMessage = error.details.map((detail: any) => detail.message).join(', ');
        logger.warn('Request validation failed', {
          path: req.path,
          method: req.method,
          error: errorMessage,
          body: req.body,
        });
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: errorMessage,
        });
      }
      next();
    } catch (err) {
      logger.error('Validation middleware error', { error: err, path: req.path });
      res.status(500).json({
        success: false,
        error: 'Internal validation error',
      });
    }
  };
};

// Phone number validation
export const validatePhoneNumber = (phone: string): boolean => {
  // Nigerian phone number validation (basic)
  const phoneRegex = /^(\+234|0)[789][01]\d{8}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

// Email validation
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Amount validation (in cents)
export const validateAmount = (amount: number): boolean => {
  return Number.isInteger(amount) && amount > 0 && amount <= 10000000; // Max ₦100,000
};

// Order validation
export const validateOrderItems = (items: any[]): boolean => {
  if (!Array.isArray(items) || items.length === 0) return false;

  return items.every(item =>
    item.product_id &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= 100
  );
};

// Address validation
export const validateAddress = (address: any): boolean => {
  return address &&
         address.raw_address &&
         address.raw_address.length >= 10 &&
         address.raw_address.length <= 500;
};

// Payment reference validation
export const validatePaymentReference = (reference: string): boolean => {
  // Basic reference code validation (alphanumeric, 8-30 chars)
  const referenceRegex = /^[A-Z0-9]{8,30}$/;
  return referenceRegex.test(reference);
};

// ID validation (UUID or numeric string)
export const validateId = (id: string): boolean => {
  const idRegex = /^[a-zA-Z0-9_-]+$/;
  return Boolean(id && id.length > 0 && id.length <= 50 && idRegex.test(id));
};

// Pagination validation
export const validatePagination = (query: any) => {
  const page = parseInt(query.page) || 1;
  const limit = parseInt(query.limit) || 20;

  return {
    page: Math.max(1, page),
    limit: Math.min(Math.max(1, limit), 100), // Max 100 items per page
  };
};

// Date range validation
export const validateDateRange = (startDate?: string, endDate?: string) => {
  const now = new Date();

  if (startDate) {
    const start = new Date(startDate);
    if (isNaN(start.getTime()) || start > now) {
      throw new Error('Invalid start date');
    }
  }

  if (endDate) {
    const end = new Date(endDate);
    if (isNaN(end.getTime()) || end > now) {
      throw new Error('Invalid end date');
    }
  }

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) {
      throw new Error('Start date cannot be after end date');
    }

    // Limit range to 1 year
    const daysDiff = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
    if (daysDiff > 365) {
      throw new Error('Date range cannot exceed 1 year');
    }
  }

  return { startDate, endDate };
};

// Location validation (lat/lng)
export const validateCoordinates = (lat: number, lng: number): boolean => {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
};

// Vehicle type validation
export const validateVehicleType = (type: string): boolean => {
  const validTypes = ['motorcycle', 'bicycle', 'van', 'car', 'truck'];
  return validTypes.includes(type);
};

// Delivery status validation
export const validateDeliveryStatus = (status: string): boolean => {
  const validStatuses = [
    'assigned', 'picked_up', 'in_transit', 'nearby', 'delivered', 'failed'
  ];
  return validStatuses.includes(status);
};

// Order status validation
export const validateOrderStatus = (status: string): boolean => {
  const validStatuses = [
    'pending_payment', 'payment_verified', 'preparing', 'ready_for_delivery',
    'in_delivery', 'delivered', 'cancelled'
  ];
  return validStatuses.includes(status);
};

// Payment status validation
export const validatePaymentStatus = (status: string): boolean => {
  const validStatuses = ['pending', 'verified', 'failed', 'refunded'];
  return validStatuses.includes(status);
};

// File upload validation (for future use)
export const validateFileUpload = (file: any): boolean => {
  if (!file) return false;

  const allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'text/plain'
  ];

  const maxSize = 5 * 1024 * 1024; // 5MB

  return allowedMimeTypes.includes(file.mimetype) && file.size <= maxSize;
};

// Rate limiting validation (simple in-memory store)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export const rateLimit = (maxRequests: number, windowMs: number) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    // Clean up expired entries
    for (const [ip, data] of rateLimitStore.entries()) {
      if (now > data.resetTime) {
        rateLimitStore.delete(ip);
      }
    }

    const record = rateLimitStore.get(key);

    if (!record || now > record.resetTime) {
      // First request or window expired
      rateLimitStore.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });
      return next();
    }

    if (record.count >= maxRequests) {
      logger.warn('Rate limit exceeded', {
        ip: key,
        path: req.path,
        userAgent: req.get('User-Agent'),
      });

      return res.status(429).json({
        success: false,
        error: 'Too many requests',
        retryAfter: Math.ceil((record.resetTime - now) / 1000),
      });
    }

    record.count++;
    next();
  };
};

// Security headers middleware
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Basic security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Remove server information
  res.removeHeader('X-Powered-By');

  next();
};

// Input sanitization
export const sanitizeInput = (input: any): any => {
  if (typeof input !== 'object' || input === null) {
    return typeof input === 'string' ? input.trim() : input;
  }

  const sanitized: any = Array.isArray(input) ? [] : {};

  for (const [key, value] of Object.entries(input)) {
    if (typeof value === 'string') {
      sanitized[key] = value.trim();
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeInput(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
};

// Main validation middleware
export const validateAndSanitize = (req: Request, res: Response, next: NextFunction) => {
  try {
    // Sanitize input
    req.body = sanitizeInput(req.body);
    req.query = sanitizeInput(req.query);
    req.params = sanitizeInput(req.params);

    // Log suspicious requests
    const userAgent = req.get('User-Agent');
    if (!userAgent || userAgent.length < 10) {
      logger.warn('Suspicious request - missing or invalid User-Agent', {
        ip: req.ip,
        path: req.path,
        userAgent,
      });
    }

    next();
  } catch (error) {
    logger.error('Validation middleware error', { error, path: req.path });
    res.status(500).json({
      success: false,
      error: 'Request validation failed',
    });
  }
};

export default {
  validateRequest,
  validatePhoneNumber,
  validateEmail,
  validateAmount,
  validateOrderItems,
  validateAddress,
  validatePaymentReference,
  validateId,
  validatePagination,
  validateDateRange,
  validateCoordinates,
  validateVehicleType,
  validateDeliveryStatus,
  validateOrderStatus,
  validatePaymentStatus,
  validateFileUpload,
  rateLimit,
  securityHeaders,
  validateAndSanitize,
  sanitizeInput,
};