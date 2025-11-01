# Implementation Plan: WhatsApp MVP Foundation

**Branch**: `001-whatsapp-mvp-foundation` | **Date**: 2025-10-28 | **Spec**: [/specs/001-whatsapp-mvp-foundation/spec.md](/specs/001-whatsapp-mvp-foundation/spec.md)
**Input**: Feature specification from `/specs/001-whatsapp-mvp-foundation/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

This implementation plan outlines the development of a WhatsApp-based grocery ordering and delivery system for Street Mart. The system will enable customers to browse products, place orders, make payments via bank transfer, and track deliveries through WhatsApp interactions. The technical approach leverages Node.js/TypeScript with Express for the backend, PostgreSQL for data persistence, Redis for caching and queue management, and the WhatsApp Business API for customer interactions.

## Technical Context

**Language/Version**: TypeScript 4.9.5 (Node.js 18+)
**Primary Dependencies**: Express 4.18.2, TypeORM 0.3.27, BullMQ 5.62.0, IORedis 5.8.2, Winston 3.18.3, Joi 17.11.0
**Storage**: PostgreSQL 8.16.3 with TypeORM ORM, Redis 5.3.2 for caching and queues
**Testing**: Jest 29.7.0 for unit tests, Vitest 0.34.6 for integration tests, Supertest for API testing
**Target Platform**: Linux server (Node.js runtime)
**Project Type**: Web application (backend API with WhatsApp integration)
**Performance Goals**: 99.9% uptime, order processing within 2 seconds, support 100 concurrent users, 95% of orders delivered within 30 minutes
**Constraints**: WhatsApp Business API rate limits (5 messages/min per customer), 10-minute payment verification window, manual payment verification initially acceptable
**Scale/Scope**: Support minimum 50 orders per day, target 95% order accuracy rate, maintain catalog of top 50 household products

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Based on the constitution requirements, the following gates must be satisfied:

1. **Test-First Principle**: All components must have tests written before implementation
   - Status: **COMPLIANT** - Test strategy defined using Jest for unit tests and Vitest for integration tests
   - Implementation: Comprehensive test suite with 90% code coverage requirement, contract tests for all API endpoints
   - Evidence: Testing framework configured in both root and backend package.json files

2. **Observability**: Structured logging and monitoring required
   - Status: **COMPLIANT** - Winston 3.18.3 configured with structured logging and Prometheus metrics
   - Implementation: Structured logging with correlation IDs, metrics collection at `/metrics` endpoint, Sentry integration for error tracking
   - Evidence: Winston dependency specified, health metrics endpoint defined in OpenAPI spec

3. **Security Requirements**: Field-level encryption for payment data and audit trails
   - Status: **COMPLIANT** - Encryption and audit trail design implemented in data model
   - Implementation: KMS-managed encryption for payment.reference_code and payment.amount_cents, immutable audit trail for all payment state transitions
   - Evidence: Data model specifies encrypted fields, audit requirements documented in research.md

4. **Performance Standards**: 99.9% uptime and sub-2-second order processing
   - Status: **COMPLIANT** - Performance targets defined and monitoring strategy implemented
   - Implementation: Order processing within 2 seconds, 99.9% uptime monitoring, Redis caching for performance optimization
   - Evidence: Performance goals defined in technical context, caching strategy documented in research.md

## Project Structure

### Documentation (this feature)

```text
specs/001-whatsapp-mvp-foundation/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   ├── openapi.yaml
│   └── templates/
│       ├── delivery_update.yaml
│       ├── order_confirmation.yaml
│       └── payment_instructions.yaml
├── checklists/
│   ├── delivery.md
│   ├── order.md
│   ├── requirements.md
│   ├── security.md
│   ├── whatsapp.md
│   └── mappings/
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── app.ts
│   ├── routes/
│   │   ├── whatsapp.ts
│   │   └── mock-whatsapp.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── validation.ts
│   │   └── rateLimiter.ts
│   ├── models/
│   │   ├── customer.ts
│   │   ├── order.ts
│   │   ├── order-item.ts
│   │   ├── payment.ts
│   │   ├── delivery.ts
│   │   ├── product.ts
│   │   ├── address.ts
│   │   └── reservation.ts
│   ├── services/
│   │   ├── customer.ts
│   │   ├── order.ts
│   │   ├── payment.ts
│   │   ├── delivery.ts
│   │   ├── product.ts
│   │   └── inventory.ts
│   ├── handlers/
│   │   ├── catalog.ts
│   │   ├── order.ts
│   │   └── delivery.ts
│   ├── lib/
│   │   ├── whatsapp.ts
│   │   ├── encryption.ts
│   │   ├── queue.ts
│   │   ├── logger.ts
│   │   ├── metrics.ts
│   │   ├── alerts.ts
│   │   ├── eta.ts
│   │   ├── health-metrics.ts
│   │   ├── sentry.ts
│   │   └── payment-reference.ts
│   ├── lib/formatters/
│   │   ├── catalog.ts
│   │   ├── order.ts
│   │   ├── delivery.ts
│   │   ├── payment.ts
│   │   ├── product.ts
│   │   └── utils.ts
│   ├── config/
│   │   ├── database.ts
│   │   ├── environment.ts
│   │   ├── redis.ts
│   │   └── zones.ts
│   ├── queues/
│   │   ├── delivery-notifications.ts
│   │   ├── low-stock-notifier.ts
│   │   └── payment-verification.ts
│   ├── types/
│   │   └── product.ts
│   ├── migrations/
│   │   ├── 1698480000000-InitialModels.ts
│   │   └── 1701234567890-CreateInitialTables.ts
│   └── test/
│       └── setup.ts
├── tests/
│   ├── phase6-t046-rate-limiter.test.ts
│   └── [additional test files]
├── package.json
├── tsconfig.json
└── vitest.config.ts

src/
├── index.ts
├── api/
│   ├── deliveries.ts
│   ├── health.ts
│   ├── payments.ts
│   └── products.ts
└── [additional root-level files]

docs/
├── ops/
│   └── runbook.md
└── security/
    ├── compliance.md
    ├── pci-gap-analysis.md
    └── pen-test-plan.md
```

**Structure Decision**: Web application with backend API focused on WhatsApp integration. The backend contains all business logic, models, services, and API endpoints. The structure follows a modular approach with clear separation of concerns between routes, services, models, and utilities. Testing is organized at both the backend level and the root level for integration testing.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
