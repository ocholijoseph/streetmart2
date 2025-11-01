# Feature Specification: Street Mart WhatsApp MVP Foundation

**Feature Branch**: `001-whatsapp-mvp-foundation`  
**Created**: 2025-10-27  
**Status**: Draft  
**Input**: Product Requirements Document for Street Mart Delivery App

## Clarifications

### Session 2025-10-27

- Q: What are the service operating hours? → A: 6:00 AM - 10:00 PM Daily
- Q: What is the maximum payment verification window? → A: 10 minutes maximum
- Q: What is the initial delivery coverage? → A: Full estate coverage with zone-based timing
- Q: What is the minimum order / delivery charge policy? → A: No minimum order; orders below ₦2,000 attract a ₦1,000 transport charge
- Q: Customer Identity Management → A: Full customer profile required (name, phone, email, delivery address, order preferences)
- Q: Order Cancellation Policy → A: Full cancellation allowed before payment verification; no cancellations after payment
- Q: Failed Payment Handling → A: Hold order in "payment pending" state for manual review by operations team
- Q: WhatsApp Message Rate Limiting → A: 5 messages per minute per customer with burst allowance of 10 messages

## User Scenarios & Testing

### User Story 1 - WhatsApp Product Catalog Access (Priority: P1)

As a resident of the estate, I want to browse available grocery items through WhatsApp so I can quickly find and order essential household products.

**Why this priority**: Core functionality enabling product discovery and sales. Essential for validating the WhatsApp-based business model.

**Independent Test**: Can be fully tested by sending catalog requests via WhatsApp and receiving properly formatted product listings with pricing.

**Acceptance Scenarios**:

1. **Given** a new customer messages the WhatsApp number
   **When** they request to see available products
   **Then** they receive a categorized list of the top 50 household items with prices

2. **Given** a customer viewing the catalog
   **When** they request details about a specific product
   **Then** they receive price, availability, and description information

3. **Given** a customer browsing products
   **When** they search for a specific item
   **Then** they receive matching products or appropriate "not found" response

### User Story 2 - Order Creation and Payment (Priority: P1)

As a resident, I want to place and pay for my grocery order through WhatsApp so I can receive delivery within 30 minutes.

**Why this priority**: Essential revenue-generating functionality and core business promise.

**Independent Test**: Can be tested by completing an order from selection to payment confirmation.

**Acceptance Scenarios**:

1. **Given** a customer has selected products
   **When** they confirm their order
   **Then** they receive an order summary with total price, including any transport charge if the subtotal is below ₦2,000

2. **Given** a confirmed order
   **When** customer requests payment instructions
   **Then** they receive bank transfer details with a unique reference code

3. **Given** a payment has been made
   **When** the transfer is verified (within 10-minute window)
   **Then** customer receives confirmation and estimated delivery time

### User Story 3 - Delivery Tracking (Priority: P1)

As a customer with a confirmed order, I want to track my delivery status so I know when my groceries will arrive.

**Why this priority**: Critical for 30-minute delivery promise and customer trust.

**Independent Test**: Can be tested by monitoring delivery status updates for a paid order.

**Acceptance Scenarios**:

1. **Given** a paid order
   **When** delivery status changes
   **Then** customer receives automated WhatsApp updates

2. **Given** an in-progress delivery
   **When** customer requests status
   **Then** they receive current status and ETA

3. **Given** a delivery delay occurs
   **When** the delay is detected
   **Then** customer receives proactive notification with new ETA

## Functional Requirements

1. Product Catalog Management:
   - Maintain catalog of top 50 household products
   - Real-time availability updates
   - Price and description management
   - Category-based organization
   - Product search functionality

2. WhatsApp Interface:
   - Natural language order processing
   - Product browsing and search
   - Order confirmation flow
   - Payment instructions delivery
   - Status update notifications
   - Customer support interaction

3. Order Processing:
   - Shopping cart management
   - Order validation and confirmation
   - Price calculation with delivery fees and transport charge rules (orders below ₦2,000 incur a ₦1,000 transport charge)
   - Order modification before payment
   - Order cancellation allowed before payment verification only
   - Order history tracking

4. Payment Handling:
   - Bank transfer instruction generation
   - Unique reference code creation
   - Payment verification workflow (10-minute window)
   - Failed payment handling: orders held in "payment pending" state for manual operations review
   - Transaction record keeping
   - Payment confirmation notifications
   - Payment amount MUST include any applicable transport charge; reconciliation must flag transport fees separately

5. Delivery Management:
   - Real-time delivery tracking
   - Zone-based delivery staff assignment
   - Customer address verification and zone mapping
   - Delivery confirmation process
   - Exception handling workflow
   - Zone-specific delivery time estimates

## Success Criteria

1. Performance Metrics:
   - MUST ensure delivery within 30 minutes of payment confirmation. Exceptions are allowed only when explicitly documented and justified in the operations runbook; for any exception the system MUST notify the customer and apply the defined compensation/rollback policy. [Constitution §I]
   - Target: 95% of orders delivered within 30 minutes as an operational target (monitored metric)
   - 99.9% system uptime (core ordering system) — measured across all hours. [Constitution §II]
   - Order processing within 2 seconds
   - Payment verification within 10 minutes
      - Support for 100 concurrent users

2. User Experience:
   - Order placement completed in under 3 minutes
   - Clear and accurate product information
   - Intuitive WhatsApp interaction flow
   - Real-time delivery status updates
   - Accessible customer support

3. Business Goals:
   - Support minimum 50 orders per day
   - Zero payment reconciliation errors
   - 95% order accuracy rate
   - Track all financial transactions
   - Maintain inventory accuracy

## Key Entities

1. Product
   - ID, name, description, price
   - Category, availability status
   - Current stock level
   - Image reference

2. Order
   - Order ID, customer info
   - Item list with quantities
   - Total amount, status
   - Payment reference
   - Delivery details

3. Customer
   - Full profile required: name, phone (WhatsApp), email, delivery address, order preferences
   - Contact information
   - Order history
   - Preferences

4. Payment
   - Transaction ID
   - Reference code
   - Amount, status
   - Timestamp
   - Verification status

5. Delivery
   - Delivery ID
   - Order reference
   - Status, ETA
   - Delivery staff assigned
   - Completion confirmation

## Open Questions

The following operational questions were resolved in the Clarifications session (see "## Clarifications").

- Operating Hours: 24/7 service with tiered delivery times
- Delivery Coverage: Full estate coverage with zone-based timing
- Payment Verification Window: 10 minutes maximum

## Assumptions & Constraints

1. Business Assumptions:
   - WhatsApp is the primary communication channel
   - Bank transfer is the only payment method for MVP
   - Full estate coverage with zone-based delivery timing
   - Free delivery for orders >= ₦2,000; orders below ₦2,000 incur a ₦1,000 transport charge
   - Single inventory location
   - Operating hours: 24/7 with tiered service levels
     - Peak hours (6:00 AM - 10:00 PM): Full service with 30-minute delivery
     - Off-peak hours (10:00 PM - 6:00 AM): Essential items only with 60-minute delivery

   ## WhatsApp Integration

   - Spec §WA-1: Webhook payload requirements: every incoming message webhook MUST include message_id, from (E.164), to (our number), timestamp (ISO8601), message_type (text/template/media), and body or template metadata (name + variables). [Trace: contracts/openapi.yaml]
   - Spec §WA-2: Outbound templates (name + variables) MUST be defined for: order_confirmation(order_number,total,eta), payment_instructions(order_number,reference_code,amount), payment_reminder(order_number,reference_code,amount), delivery_update(order_number,status,eta), support_response(ticket_id). Templates MUST be used for high-volume notifications.
   - Spec §WA-3: Rate limiting and quotas: provider limits MUST be respected. Default requirement: per-customer message cap 5 messages/min with burst allowance of 10 messages; global template send cap 120 templates/min. Implement server-side throttling and queueing to comply with provider limits and avoid rejections.
   - Spec §WA-4: Retry and backoff policy: failed outbound sends MUST be retried with exponential backoff (initial 2s, multiplier 2, max retries 5). Failures after max retry MUST surface to operations with failure reason.
   - Spec §WA-5: Mock WhatsApp mode: development environments MUST provide a mock webhook endpoint and a `contracts/templates/` folder with example templates and sample payloads for local testing.

   ## Payment & Security

   - Spec §PAY-1: Field-level encryption: Payment-sensitive fields (payment.reference_code, payment.amount_cents, any customer PII stored for reconciliation) MUST be encrypted at rest using a KMS-managed key. Key rotation policy MUST be documented in ops runbook.
   - Spec §PAY-2: Audit trail: All payment state transitions (pending -> verified -> refunded) MUST record actor (user/system id), timestamp, and optional evidence_url. Audit records MUST be immutable and queryable.
   - Spec §PAY-3: PCI scope: The MVP uses bank transfers only; however, encryption and audit requirements are MUSTs per constitution. Any future card-based payment integration MUST trigger a PCI scope review.
   - Spec §PAY-4: Duplicate payment handling: The system MUST provide idempotency via unique payment.reference_code and detect duplicate payments by matching reference_code + amount; duplicates MUST be flagged for reconciliation and customer notification.
   - Spec §PAY-5: Manual verification workflow: Operations UI (admin) MUST allow staff to mark payments verified, attach proof (screenshot/upload), and trigger order state transition. Reconciliation API MUST exist for later automation.

   ## Inventory & Stock Management

   - Spec §INV-1: Reservation semantics: At order creation the system MUST place a soft reservation for requested items for the duration of the payment window (10 minutes). Reservation expiry MUST release stock back to available inventory.
   - Spec §INV-2: Stock decrement timing: Final stock decrement occurs on payment verification (state -> paid). To avoid oversell, reservations reduce available stock immediately while reserved quantity is tracked.
   - Spec §INV-3: Low-stock handling: Define low_stock_threshold per product (default 5 units). When stock <= threshold, operations MUST receive low-stock alerts and products may be auto-marked inactive if stock == 0.
   - Spec §INV-4: Partial fulfillment: If a product becomes unavailable before payment verification, operations MUST be able to propose replacements or partial fulfillment flows; customer notifications templates MUST be defined.

   ## Zones & ETA Calculation

   - Spec §DEL-1: Zone definitions: Define discrete zone IDs (Z1..Z6) mapped to canonical estate areas/landmarks. Each zone MUST include conservative base ETA (minutes) and access notes (gates, stairs, vehicle restrictions).
   - Spec §DEL-2: ETA formula: ETA = base_zone_time + dynamic_adjustment(load_factor, traffic_factor). base_zone_time is a static per-zone estimate; dynamic_adjustment is computed from current queue length and historical deviation.
   - Spec §DEL-3: Off-peak handling: During off-peak hours (10:00 PM - 6:00 AM) use off-peak multipliers; ETA expectations are relaxed to the off-peak SLA (60 minutes for essential items).
   - Spec §DEL-4: Exceptional conditions: Weather/estate closures MUST be reflected in ETA calculation and trigger proactive customer communication templates.


2. Technical Constraints:
   - WhatsApp Business API message limits
   - Manual payment verification initially acceptable
   - Basic inventory tracking sufficient for MVP
   - Limited concurrent order processing
   - Manual delivery assignment for MVP phase

3. Dependencies:
   - Estate security access approval
   - WhatsApp Business Account approval
   - Bank account for payments
   - Delivery staff availability
   - Product supplier arrangements

## Security & Privacy

1. Data Protection:
   - Encrypt customer personal information
   - Secure storage of delivery addresses
   - Protection of payment details
   - Access controls for staff
   - Regular security audits

2. Transaction Security:
   - Unique reference codes
   - Payment verification process
   - Transaction logging
   - Audit trail maintenance
   - Fraud prevention measures

### User Story 1 - [Brief Title] (Priority: P1)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently - e.g., "Can be fully tested by [specific action] and delivers [specific value]"]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]
2. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 2 - [Brief Title] (Priority: P2)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 3 - [Brief Title] (Priority: P3)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

[Add more user stories as needed, each with an assigned priority]

### Edge Cases

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right edge cases.
-->

- What happens when [boundary condition]?
- How does system handle [error scenario]?

## Requirements *(mandatory)*

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right functional requirements.
-->

### Functional Requirements

- **FR-001**: System MUST [specific capability, e.g., "allow users to create accounts"]
- **FR-002**: System MUST [specific capability, e.g., "validate email addresses"]  
- **FR-003**: Users MUST be able to [key interaction, e.g., "reset their password"]
- **FR-004**: System MUST [data requirement, e.g., "persist user preferences"]
- **FR-005**: System MUST [behavior, e.g., "log all security events"]

*Example of marking unclear requirements:*

-- **FR-006**: System MUST associate customers by WhatsApp phone number (implicit identity) for MVP; no separate account creation required
-- **FR-007**: System MUST retain customer and transaction data for 2 years unless regulatory requirements mandate otherwise

### Key Entities *(include if feature involves data)*

- **[Entity 1]**: [What it represents, key attributes without implementation]
- **[Entity 2]**: [What it represents, relationships to other entities]

## Success Criteria *(mandatory)*

<!--
  ACTION REQUIRED: Define measurable success criteria.
  These must be technology-agnostic and measurable.
-->

### Measurable Outcomes

- **SC-001**: [Measurable metric, e.g., "Users can complete account creation in under 2 minutes"]
- **SC-002**: [Measurable metric, e.g., "System handles 1000 concurrent users without degradation"]
- **SC-003**: [User satisfaction metric, e.g., "90% of users successfully complete primary task on first attempt"]
- **SC-004**: [Business metric, e.g., "Reduce support tickets related to [X] by 50%"]
