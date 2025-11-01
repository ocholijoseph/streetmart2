---

description: "Task list for WhatsApp MVP Foundation feature implementation"
---

# Tasks: WhatsApp MVP Foundation

**Input**: Design documents from `/specs/001-whatsapp-mvp-foundation/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: The examples below include test tasks. Tests are OPTIONAL - only include them if explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- **Web app**: `backend/src/`, `frontend/src/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume web app structure based on plan.md

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure per implementation plan
- [ ] T002 Initialize TypeScript project with Express dependencies in backend/package.json
- [ ] T003 [P] Configure linting and formatting tools in backend/.eslintrc.js and backend/.prettierrc
- [ ] T004 [P] Setup TypeScript configuration in backend/tsconfig.json
- [ ] T005 [P] Configure testing frameworks (Jest for unit, Vitest for integration) in backend/jest.config.json and backend/vitest.config.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Setup database schema and migrations framework in backend/src/config/database.ts
- [ ] T007 [P] Implement authentication/authorization framework in backend/src/middleware/auth.ts
- [ ] T008 [P] Setup API routing and middleware structure in backend/src/app.ts
- [ ] T009 Create base models/entities that all stories depend on in backend/src/models/
- [ ] T010 Configure error handling and logging infrastructure in backend/src/lib/logger.ts
- [ ] T011 Setup environment configuration management in backend/src/config/environment.ts
- [ ] T012 Setup Redis configuration for caching and queues in backend/src/config/redis.ts
- [ ] T013 Setup Winston structured logging with correlation IDs in backend/src/lib/logger.ts
- [ ] T014 Setup rate limiting infrastructure in backend/src/middleware/rateLimiter.ts
- [ ] T015 Setup encryption utilities for sensitive data in backend/src/lib/encryption.ts
- [ ] T016 Setup queue management with BullMQ in backend/src/lib/queue.ts
- [ ] T017 Setup metrics collection in backend/src/lib/metrics.ts
- [ ] T018 Setup WhatsApp integration library in backend/src/lib/whatsapp.ts

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - WhatsApp Product Catalog Access (Priority: P1) 🎯 MVP

**Goal**: Enable customers to browse available grocery items through WhatsApp

**Independent Test**: Can be fully tested by sending catalog requests via WhatsApp and receiving properly formatted product listings with pricing

### Tests for User Story 1 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T019 [P] [US1] Contract test for GET /products endpoint in backend/tests/contract/test-products.ts
- [ ] T020 [P] [US1] Contract test for GET /products/{product_id} endpoint in backend/tests/contract/test-product-details.ts
- [ ] T021 [P] [US1] Integration test for WhatsApp catalog request flow in backend/tests/integration/test-whatsapp-catalog.ts

### Implementation for User Story 1

- [ ] T022 [P] [US1] Create Product model in backend/src/models/product.ts
- [ ] T023 [P] [US1] Create Customer model in backend/src/models/customer.ts
- [ ] T024 [US1] Implement ProductService in backend/src/services/product.ts (depends on T022)
- [ ] T025 [US1] Implement CustomerService in backend/src/services/customer.ts (depends on T023)
- [ ] T026 [US1] Implement catalog handler in backend/src/handlers/catalog.ts (depends on T024, T025)
- [ ] T027 [US1] Implement WhatsApp catalog message formatter in backend/src/lib/formatters/catalog.ts
- [ ] T028 [US1] Implement GET /products endpoint in backend/src/api/products.ts (depends on T024)
- [ ] T029 [US1] Implement GET /products/{product_id} endpoint in backend/src/api/products.ts (depends on T024)
- [ ] T030 [US1] Implement WhatsApp webhook handler for catalog requests in backend/src/routes/whatsapp.ts
- [ ] T031 [US1] Add product search functionality in backend/src/services/product.ts
- [ ] T032 [US1] Add product categorization in backend/src/services/product.ts
- [ ] T033 [US1] Add validation and error handling for catalog operations
- [ ] T034 [US1] Add logging for catalog operations in backend/src/handlers/catalog.ts

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Order Creation and Payment (Priority: P1) 🎯 MVP

**Goal**: Enable customers to place and pay for grocery orders through WhatsApp

**Independent Test**: Can be tested by completing an order from selection to payment confirmation

### Tests for User Story 2 (OPTIONAL - only if tests requested) ⚠️

- [ ] T035 [P] [US2] Contract test for POST /orders endpoint in backend/tests/contract/test-orders.ts
- [ ] T036 [P] [US2] Contract test for POST /payments/verify endpoint in backend/tests/contract/test-payments.ts
- [ ] T037 [P] [US2] Integration test for order creation and payment flow in backend/tests/integration/test-order-payment.ts

### Implementation for User Story 2

- [ ] T038 [P] [US2] Create Order model in backend/src/models/order.ts
- [ ] T039 [P] [US2] Create OrderItem model in backend/src/models/order-item.ts
- [ ] T040 [P] [US2] Create Payment model in backend/src/models/payment.ts
- [ ] T041 [P] [US2] Create Address model in backend/src/models/address.ts
- [ ] T042 [P] [US2] Create Reservation model in backend/src/models/reservation.ts
- [ ] T043 [US2] Implement OrderService in backend/src/services/order.ts (depends on T038, T039, T041)
- [ ] T044 [US2] Implement PaymentService in backend/src/services/payment.ts (depends on T040)
- [ ] T045 [US2] Implement order handler in backend/src/handlers/order.ts (depends on T043, T044)
- [ ] T046 [US2] Implement WhatsApp order message formatter in backend/src/lib/formatters/order.ts
- [ ] T047 [US2] Implement WhatsApp payment message formatter in backend/src/lib/formatters/payment.ts
- [ ] T048 [US2] Implement POST /orders endpoint in backend/src/api/orders.ts (depends on T043)
- [ ] T049 [US2] Implement POST /payments/verify endpoint in backend/src/api/payments.ts (depends on T044)
- [ ] T050 [US2] Implement WhatsApp webhook handler for order creation in backend/src/routes/whatsapp.ts
- [ ] T051 [US2] Implement payment reference code generation in backend/src/lib/payment-reference.ts
- [ ] T052 [US2] Implement inventory reservation system in backend/src/services/inventory.ts
- [ ] T053 [US2] Implement payment verification queue in backend/src/queues/payment-verification.ts
- [ ] T054 [US2] Add validation and error handling for order operations
- [ ] T055 [US2] Add logging for order and payment operations
- [ ] T056 [US2] Implement order cancellation before payment verification

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Delivery Tracking (Priority: P1) 🎯 MVP

**Goal**: Enable customers to track their delivery status through WhatsApp

**Independent Test**: Can be tested by monitoring delivery status updates for a paid order

### Tests for User Story 3 (OPTIONAL - only if tests requested) ⚠️

- [ ] T057 [P] [US3] Contract test for GET /deliveries/{delivery_id}/status endpoint in backend/tests/contract/test-deliveries.ts
- [ ] T058 [P] [US3] Contract test for PUT /deliveries/{delivery_id}/status endpoint in backend/tests/contract/test-deliveries.ts
- [ ] T059 [P] [US3] Integration test for delivery tracking flow in backend/tests/integration/test-delivery-tracking.ts

### Implementation for User Story 3

- [ ] T060 [P] [US3] Create Delivery model in backend/src/models/delivery.ts
- [ ] T061 [US3] Implement DeliveryService in backend/src/services/delivery.ts (depends on T060)
- [ ] T062 [US3] Implement delivery handler in backend/src/handlers/delivery.ts (depends on T061)
- [ ] T063 [US3] Implement WhatsApp delivery message formatter in backend/src/lib/formatters/delivery.ts
- [ ] T064 [US3] Implement GET /deliveries/{delivery_id}/status endpoint in backend/src/api/deliveries.ts (depends on T061)
- [ ] T065 [US3] Implement PUT /deliveries/{delivery_id}/status endpoint in backend/src/api/deliveries.ts (depends on T061)
- [ ] T066 [US3] Implement WhatsApp webhook handler for delivery status requests in backend/src/routes/whatsapp.ts
- [ ] T067 [US3] Implement ETA calculation in backend/src/lib/eta.ts
- [ ] T068 [US3] Implement zone configuration in backend/src/config/zones.ts
- [ ] T069 [US3] Implement delivery notifications queue in backend/src/queues/delivery-notifications.ts
- [ ] T070 [US3] Add validation and error handling for delivery operations
- [ ] T071 [US3] Add logging for delivery operations
- [ ] T072 [US3] Implement proactive delivery delay notifications

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T073 [P] Documentation updates in docs/
- [ ] T074 Code cleanup and refactoring
- [ ] T075 Performance optimization across all stories
- [ ] T076 [P] Additional unit tests (if requested) in backend/tests/unit/
- [ ] T077 Security hardening
- [ ] T078 Run quickstart.md validation
- [ ] T079 Implement low stock notifications in backend/src/queues/low-stock-notifier.ts
- [ ] T080 Implement health check endpoint in backend/src/api/health.ts
- [ ] T081 Implement metrics endpoint in backend/src/api/metrics.ts
- [ ] T082 Implement mock WhatsApp endpoint for testing in backend/src/routes/mock-whatsapp.ts
- [ ] T083 Create database migrations in backend/src/migrations/
- [ ] T084 Setup test database fixtures in backend/src/test/setup.ts
- [ ] T085 Implement error handling middleware in backend/src/middleware/error.ts
- [ ] T086 Implement request validation middleware in backend/src/middleware/validation.ts
- [ ] T087 Implement Sentry integration for error tracking in backend/src/lib/sentry.ts
- [ ] T088 Implement health metrics collection in backend/src/lib/health-metrics.ts

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - May integrate with US1 but should be independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - May integrate with US1/US2 but should be independently testable

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation
- Models before services
- Services before endpoints
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together (if tests requested):
Task: "Contract test for GET /products endpoint in backend/tests/contract/test-products.ts"
Task: "Contract test for GET /products/{product_id} endpoint in backend/tests/contract/test-product-details.ts"
Task: "Integration test for WhatsApp catalog request flow in backend/tests/integration/test-whatsapp-catalog.ts"

# Launch all models for User Story 1 together:
Task: "Create Product model in backend/src/models/product.ts"
Task: "Create Customer model in backend/src/models/customer.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence