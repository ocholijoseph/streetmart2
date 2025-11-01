# Research Document: WhatsApp MVP Foundation

**Date**: 2025-10-28  
**Feature**: WhatsApp MVP Foundation  
**Purpose**: Research findings to resolve technical unknowns and inform implementation decisions

## WhatsApp Business API Integration

### Decision: Use WhatsApp Business Cloud API with Webhook Integration
**Rationale**: The Cloud API provides a serverless solution without requiring on-premise infrastructure, reducing operational complexity. Webhook integration enables real-time message processing which is essential for the 30-minute delivery promise.

**Alternatives considered**:
1. WhatsApp Business On-Premise API - Rejected due to infrastructure complexity and maintenance overhead
2. Third-party WhatsApp providers (Twilio, MessageBird) - Rejected for MVP due to additional cost layers and potential vendor lock-in

### Implementation Details:
- Webhook endpoint: `/api/whatsapp/webhook` for receiving incoming messages
- Message templates will be pre-approved for high-volume notifications
- Rate limiting: 5 messages/minute per customer with burst allowance of 10 messages
- Retry policy: Exponential backoff (initial 2s, multiplier 2, max retries 5)

## Payment Processing Architecture

### Decision: Bank Transfer with Manual Verification for MVP
**Rationale**: Bank transfers are widely used in Nigeria, avoid PCI compliance requirements for MVP, and provide clear audit trails. Manual verification is acceptable for the initial phase while building trust with the payment processor.

**Alternatives considered**:
1. Card payment integration - Rejected due to PCI compliance requirements and complexity for MVP
2. Mobile money integration - Considered for future phases but bank transfer provides broader coverage
3. Cryptocurrency - Rejected due to volatility and limited adoption

### Security Implementation:
- Field-level encryption for payment reference codes and amounts using KMS-managed keys
- Immutable audit trail for all payment state transitions
- Idempotency via unique payment reference codes
- Duplicate payment detection by matching reference_code + amount

## Database Schema Design

### Decision: PostgreSQL with TypeORM
**Rationale**: PostgreSQL provides strong ACID compliance essential for financial transactions, supports JSON fields for flexible WhatsApp message storage, and has excellent TypeScript support through TypeORM.

**Alternatives considered**:
1. MongoDB - Rejected due to weaker transactional guarantees needed for payment processing
2. MySQL - Considered but PostgreSQL's JSON support and TypeORM integration were superior

### Key Design Patterns:
- Soft reservations for inventory during payment window (10 minutes)
- Optimistic concurrency control for order updates
- Audit logging triggers for payment state changes

## Queue and Notification System

### Decision: BullMQ with Redis
**Rationale**: BullMQ provides robust job processing with retry mechanisms, delayed jobs, and priority queues. Redis offers excellent performance for the expected message volume.

**Alternatives considered**:
1. RabbitMQ - Rejected due to additional infrastructure complexity
2. AWS SQS - Considered but would introduce external dependency and latency

### Queue Structure:
- `delivery-notifications`: High priority for delivery status updates
- `payment-verification`: Medium priority for payment processing
- `low-stock-notifier`: Low priority for inventory alerts

## Rate Limiting Strategy

### Decision: Token Bucket Algorithm with Redis Storage
**Rationale**: Token bucket allows burst capacity while maintaining average rate limits. Redis storage enables distributed rate limiting across multiple server instances.

**Implementation Details**:
- 5 tokens per minute per customer (refill rate)
- Maximum bucket capacity of 10 tokens (burst allowance)
- Global template send limit of 120 templates/minute
- Sliding window implementation to prevent abuse at minute boundaries

## Zone-based ETA Calculation

### Decision: Static Base Times with Dynamic Adjustments
**Rationale**: Static base times provide predictable estimates while dynamic adjustments account for current load and conditions.

**Formula**: `ETA = base_zone_time + dynamic_adjustment(load_factor, traffic_factor)`

**Implementation Details**:
- 6 discrete zones (Z1-Z6) mapped to estate areas
- Base times ranging from 15-30 minutes depending on zone
- Load factor based on current active deliveries per zone
- Traffic factor from historical delivery time deviations
- Off-peak multiplier (1.5x) for 10 PM - 6 AM deliveries

## Testing Strategy

### Decision: Jest for Unit Tests, Vitest for Integration Tests
**Rationale**: Jest provides excellent mocking capabilities for unit tests, while Vitest offers faster execution for integration tests with better TypeScript support.

**Test Coverage Requirements**:
- Minimum 90% code coverage for business logic
- Contract tests for all API endpoints
- Integration tests for WhatsApp message flows
- Performance tests for rate limiting and queue processing

## Monitoring and Observability

### Decision: Winston for Structured Logging, Prometheus for Metrics
**Rationale**: Winston provides flexible structured logging with correlation IDs. Prometheus offers industry-standard metrics collection with Grafana visualization.

**Key Metrics**:
- Order processing time (target: <2 seconds)
- Payment verification time (target: <10 minutes)
- Delivery time (target: 95% within 30 minutes)
- WhatsApp message delivery rate
- System uptime (target: 99.9%)

## Security Considerations

### Decision: Defense in Depth Approach
**Rationale**: Multiple security layers provide protection against different attack vectors.

**Implementation Details**:
- Input validation using Joi schemas
- Rate limiting at multiple levels (per customer, per IP, global)
- Field-level encryption for sensitive data
- Immutable audit trails for financial transactions
- Regular security audits and penetration testing

## Deployment Architecture

### Decision: Docker Containers with Environment-Specific Configurations
**Rationale**: Containers provide consistent deployment environments and simplify scaling. Environment-specific configurations allow for proper separation of development, staging, and production.

**Key Components**:
- Application container with Node.js runtime
- PostgreSQL database with connection pooling
- Redis for caching and queue management
- Nginx reverse proxy for SSL termination
- Prometheus and Grafana for monitoring

## Performance Optimization

### Decision: Caching Strategy with Database Query Optimization
**Rationale**: Caching frequently accessed data reduces database load, while query optimization ensures efficient data retrieval.

**Implementation Details**:
- Redis cache for product catalog (TTL: 5 minutes)
- Database connection pooling (max 20 connections)
- Query optimization with proper indexing
- Lazy loading for related entities
- Pagination for large result sets

## Error Handling and Recovery

### Decision: Graceful Degradation with Circuit Breaker Pattern
**Rationale**: System should remain partially functional even when some components fail, with automatic recovery when issues are resolved.

**Implementation Details**:
- Circuit breaker for external API calls (WhatsApp, payment verification)
- Graceful degradation when WhatsApp is unavailable (queue messages)
- Automatic retry with exponential backoff for transient failures
- Manual override capabilities for critical operations
- Comprehensive error logging and alerting

## Future Scalability Considerations

### Decision: Modular Architecture with Clear Separation of Concerns
**Rationale**: Modular design enables independent scaling of different components based on load patterns.

**Key Considerations**:
- Microservice-ready architecture for future splitting
- Database sharding strategy for high-volume order processing
- CDN integration for static assets
- Load balancing for horizontal scaling
- Event-driven architecture for loose coupling
