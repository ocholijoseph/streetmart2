# Quick Start Guide: WhatsApp MVP Foundation

**Date**: 2025-10-28  
**Feature**: WhatsApp MVP Foundation  
**Purpose**: Quick setup and development guide for the WhatsApp ordering system

## Overview

This guide provides step-by-step instructions for setting up the development environment and running the Street Mart WhatsApp MVP application. The system enables customers to browse products, place orders, make payments, and track deliveries through WhatsApp interactions.

## Prerequisites

### System Requirements
- Node.js 18+ 
- PostgreSQL 13+
- Redis 6+
- Docker & Docker Compose (optional but recommended)

### Development Tools
- Git
- VS Code (recommended)
- Postman or similar API testing tool
- PostgreSQL client (pgAdmin, DBeaver, or psql)

### External Services
- WhatsApp Business API account (for production)
- Bank account for payment processing
- Phone number with WhatsApp Business capability

## Environment Setup

### 1. Clone Repository

```bash
git clone <repository-url>
cd streetmart2
```

### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

### 3. Environment Configuration

Create environment files for both root and backend:

```bash
# Root environment file
cp .env.example .env

# Backend environment file
cp backend/.env.example backend/.env
```

Configure the following environment variables:

**Root .env**:
```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://username:password@localhost:5432/streetmart
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-jwt-secret-key
SENTRY_DSN=your-sentry-dsn
WHATSAPP_WEBHOOK_VERIFY_TOKEN=your-webhook-verify-token
WHATSAPP_API_TOKEN=your-whatsapp-api-token
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
```

**Backend .env**:
```env
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://username:password@localhost:5432/streetmart
REDIS_URL=redis://localhost:6379
```

### 4. Database Setup

```bash
# Create database
createdb streetmart

# Run migrations
npm run migration:run

# Seed initial data (optional)
npm run seed
```

### 5. Redis Setup

Start Redis server:
```bash
redis-server
```

## Running the Application

### Development Mode

```bash
# Start the main application
npm run dev

# Or start backend separately
cd backend
npm run dev
```

The application will be available at:
- Main API: http://localhost:3000
- Backend API: http://localhost:3001
- Health check: http://localhost:3000/health

### Docker Mode

```bash
# Build and start all services
docker-compose up

# Or in detached mode
docker-compose up -d
```

## Testing the System

### 1. Health Check

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-10-28T14:00:00.000Z",
  "version": "0.1.0"
}
```

### 2. Product Catalog

```bash
# Get all products
curl http://localhost:3000/products

# Search products
curl "http://localhost:3000/products?q=milk"

# Get specific product
curl http://localhost:3000/products/{product-id}
```

### 3. WhatsApp Webhook Testing

Use ngrok to expose your local webhook for WhatsApp testing:

```bash
# Start ngrok
ngrok http 3000

# Update your WhatsApp webhook URL to:
# https://your-ngrok-id.ngrok.io/whatsapp/webhook
```

### 4. Order Creation

```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_phone": "+2348012345678",
    "items": [
      {
        "product_id": "product-uuid-here",
        "quantity": 2
      }
    ],
    "delivery_address": {
      "street_address": "123 Estate Road, Phase 1",
      "landmark": "Near the main gate",
      "zone_id": "Z1"
    }
  }'
```

## Key Workflows

### Customer Order Flow

1. **Product Discovery**: Customer messages "MENU" or "CATALOG" to WhatsApp number
2. **Order Placement**: Customer replies with product codes and quantities
3. **Order Confirmation**: System sends order summary with total
4. **Payment Instructions**: System sends bank transfer details with reference code
5. **Payment Verification**: Customer replies "PAID {reference_code}" after transfer
6. **Order Processing**: System verifies payment and prepares order
7. **Delivery Updates**: System sends real-time delivery status updates
8. **Order Completion**: Customer receives delivery confirmation

### Admin Operations

1. **Payment Verification**: Operations staff verifies bank transfers
2. **Delivery Assignment**: Delivery staff assigned to orders
3. **Status Updates**: Real-time delivery status tracking
4. **Inventory Management**: Product stock level updates
5. **Customer Support**: Handle customer inquiries and issues

## Development Guidelines

### Code Organization

```
backend/src/
├── models/          # Database models (TypeORM entities)
├── services/        # Business logic services
├── routes/          # API route handlers
├── middleware/      # Express middleware
├── handlers/        # WhatsApp message handlers
├── lib/            # Utility libraries
├── config/         # Configuration files
├── queues/         # BullMQ job processors
└── types/          # TypeScript type definitions
```

### Testing

```bash
# Run unit tests
npm test

# Run integration tests
npm run test:integration

# Run with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

### Database Migrations

```bash
# Generate new migration
npm run migration:generate -- -n MigrationName

# Create blank migration
npm run migration:create -- -n MigrationName

# Run migrations
npm run migration:run

# Revert last migration
npm run migration:revert
```

## Monitoring and Debugging

### Logging

The application uses Winston for structured logging. Logs are available at:
- Console output in development
- Log files in production (configured in winston config)

### Metrics

Prometheus metrics are exposed at `/metrics` endpoint:
- Request counts and durations
- Error rates
- Database connection pool status
- Queue processing metrics

### Debug Mode

Enable debug logging:
```bash
DEBUG=* npm run dev
```

## Common Issues and Solutions

### Database Connection Issues

1. Ensure PostgreSQL is running
2. Check connection string in .env file
3. Verify database exists and migrations are run

### Redis Connection Issues

1. Ensure Redis server is running
2. Check Redis URL in .env file
3. Verify Redis is accessible from application

### WhatsApp Webhook Issues

1. Verify webhook URL is accessible (use ngrok for local development)
2. Check webhook verify token matches WhatsApp configuration
3. Ensure SSL certificate is valid for production

### Rate Limiting Issues

1. Check Redis is running for distributed rate limiting
2. Verify rate limit configuration
3. Monitor rate limit headers in API responses

## Production Deployment

### Environment Variables

Production requires additional environment variables:
```env
NODE_ENV=production
DATABASE_SSL=true
REDIS_TLS=true
SENTRY_DSN=your-production-sentry-dsn
WHATSAPP_API_TOKEN=your-production-whatsapp-token
```

### Security Considerations

1. Enable SSL/TLS for all endpoints
2. Configure firewall rules
3. Set up database connection encryption
4. Enable Redis authentication
5. Configure proper CORS policies
6. Set up security headers

### Scaling Considerations

1. Use connection pooling for database
2. Configure Redis clustering for high availability
3. Set up load balancer for multiple instances
4. Configure horizontal pod autoscaling
5. Implement database read replicas

## Support and Resources

### Documentation
- [API Documentation](./contracts/openapi.yaml)
- [Data Model](./data-model.md)
- [Research Findings](./research.md)
- [Implementation Plan](./plan.md)

### Troubleshooting
- Check application logs for error details
- Verify all external services are accessible
- Test API endpoints individually
- Monitor system metrics and alerts

### Contact
- Development team: dev-team@streetmart.com
- Operations team: ops-team@streetmart.com
- Support: support@streetmart.com
