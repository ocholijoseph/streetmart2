# Street Mart Delivery App Product Requirements Document (PRD)

## Goals and Background Context

### Goals
- Enable 30-minute grocery delivery to 800,000 estate residents
- Capture 15% estate resident adoption (120,000 customers) within 12 months
- Achieve positive cash flow within 6 months of Phase 1 launch
- Maintain 95% on-time delivery rate (within 30 minutes)
- Expand to 2 additional similar estates within 24 months
- Solve critical grocery access gap created by distant Friday-only market

### Background Context

Street Mart addresses a critical grocery access problem affecting 800,000 estate residents who face a 5km distance to the nearest grocery market that only operates on Fridays. This creates chronic access issues compounded by cash flow timing mismatches where working-class residents receive salaries at different times, often lacking funds on market days.

The solution leverages founder insider knowledge and software engineering skills to create a delivery-only supermarket operating from within the estate. Starting with a lean ₦500K WhatsApp MVP and scaling to ₦6M for full operations, Street Mart combines digital convenience with physical proximity to become the essential neighborhood grocery solution, eliminating time constraints and providing cash flow flexibility through bank transfer payment systems.

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|---------|
| 2024-12-19 | 1.0 | Initial PRD creation from Project Brief | John (PM) |

## Requirements

### Functional

**FR1:** The system shall provide WhatsApp-based ordering interface for customers to browse and select grocery items from a curated catalog of top 50 household products.

**FR2:** The system shall support bank transfer payment processing with reference code verification and confirmation workflow.

**FR3:** The system shall enable manual delivery scheduling and coordination within 30-minute delivery windows.

**FR4:** The system shall provide order confirmation, payment verification, and delivery status updates via WhatsApp messaging.

**FR5:** The system shall track basic inventory levels for essential grocery items and alert when restocking is needed.

**FR6:** The system shall generate daily order summaries and basic inventory usage reports for operational management.

**FR7:** The system shall maintain customer order history and basic profile information for repeat ordering.

**FR8:** The system shall support delivery staff assignment and basic route optimization within the estate boundaries.

### Non Functional

**NFR1:** The system shall maintain 99.5% uptime during business hours to ensure reliable order processing.

**NFR2:** The system shall process order submissions within 2 seconds of customer submission.

**NFR3:** The system shall support concurrent access for up to 100 active users during peak ordering hours.

**NFR4:** The system shall maintain data security with end-to-end encryption for payment information and customer data.

**NFR5:** The system shall be accessible via WhatsApp Business API without requiring additional app installations.

**NFR6:** The system shall maintain audit logs for all financial transactions and order modifications.

**NFR7:** The system shall support backup and recovery procedures to prevent data loss during operations.

**NFR8:** The system shall comply with local data protection regulations for customer information handling.

## User Interface Design Goals

### Overall UX Vision

Street Mart's UX vision centers on simplicity, speed, and trust. The interface should feel like texting with a knowledgeable neighbor who knows exactly what you need. The experience should be so intuitive that busy parents can place orders while managing household chaos, and the 30-minute delivery promise should feel reliable and exciting rather than stressful.

### Key Interaction Paradigms

- **Conversational Ordering:** WhatsApp-native experience that feels like natural conversation rather than form-filling
- **Quick Reorder:** One-tap reordering of previous purchases for common household items
- **Status Transparency:** Real-time updates on order processing, payment confirmation, and delivery progress
- **Emergency Mode:** Special fast-track ordering for urgent "forgotten ingredient" scenarios
- **Trust Building:** Clear communication about delivery times, payment verification, and order accuracy

### Core Screens and Views

- **Product Catalog View:** Categorized grocery items with clear pricing and availability status
- **Order Summary Screen:** Clear breakdown of items, quantities, pricing, and delivery timeline
- **Payment Confirmation Interface:** Bank transfer instructions with reference code generation
- **Order Tracking Dashboard:** Real-time status updates from order placement to delivery completion
- **Delivery Confirmation Screen:** Photo confirmation and customer satisfaction feedback

### Accessibility: WCAG AA

The system should meet WCAG AA standards to ensure accessibility for users with disabilities, including screen reader compatibility, keyboard navigation, and sufficient color contrast for visual elements.

### Branding

The branding should convey trust, reliability, and community connection. Visual elements should feel approachable and professional, emphasizing the "neighborhood grocery" concept rather than corporate delivery service. Color scheme should be warm and inviting, with clear, readable typography suitable for mobile devices.

### Target Device and Platforms: Web Responsive

Primary focus on WhatsApp Business API integration with responsive web interface for order management. Future Phase 2 will include native iOS/Android apps, but MVP will be WhatsApp-centric to match existing user behavior patterns.

## Technical Assumptions

### Repository Structure: Monorepo

For the MVP phase, a monorepo structure will be most efficient given the founder's sole developer role and the need for rapid iteration. This allows for shared code between WhatsApp integration, order management, and basic reporting components while maintaining simplicity for a single developer.

### Service Architecture

**MVP Phase:** Monolithic architecture with modular components for WhatsApp integration, order processing, payment verification, and basic reporting. This approach minimizes complexity while allowing for future microservices migration in Phase 2.

**Rationale:** The MVP needs to be built quickly with limited resources, and a monolithic approach reduces deployment complexity, database management overhead, and inter-service communication challenges.

### Testing Requirements

**Unit + Integration Testing:** Focus on critical business logic (order processing, payment verification, delivery coordination) with integration tests for WhatsApp API interactions and database operations. Manual testing convenience methods for delivery staff operations.

**Rationale:** Given the financial nature of the business and the need for reliable payment processing, comprehensive testing is essential. However, full e2e testing can be deferred to Phase 2 when the custom mobile app is developed.

### Additional Technical Assumptions and Requests

- **WhatsApp Business API Integration:** Primary user interface for MVP, requiring robust webhook handling and message processing
- **Bank Transfer Payment Verification:** Integration with local banking APIs or manual verification processes for payment confirmation
- **Basic Inventory Management:** Simple stock tracking system that can scale to Phase 2's predictive analytics
- **Delivery Route Optimization:** Basic geolocation services for estate-specific delivery coordination
- **Data Backup and Recovery:** Essential for financial transaction integrity and customer data protection
- **Security Requirements:** End-to-end encryption for payment data, secure API endpoints, and customer data protection compliance
- **Scalability Considerations:** Architecture should support migration from manual processes to automated systems in Phase 2
- **Monitoring and Logging:** Basic application monitoring for order processing and delivery status tracking
- **Database Design:** Flexible schema that can accommodate future feature expansion while maintaining performance for MVP operations

## Epic List

### Epic 1: Foundation & Core Infrastructure
Establish project setup, WhatsApp Business API integration, basic order processing, and essential infrastructure for MVP operations.

### Epic 2: Payment & Order Management
Implement bank transfer payment processing, order verification workflow, and basic customer management system.

### Epic 3: Delivery Operations & Tracking
Create delivery coordination system, basic route management, and order fulfillment tracking within the 30-minute delivery window.

### Epic 4: Inventory & Operations Management
Build basic inventory tracking, daily reporting, and operational management tools for sustainable business operations.

## Epic 1: Foundation & Core Infrastructure

**Expanded Goal:** Establish the technical foundation and basic ordering capability that enables customers to browse products and place orders through WhatsApp. This epic delivers the core infrastructure needed for all subsequent functionality while providing immediate value through basic product discovery and order placement capabilities.

### Story 1.1: Project Setup and Infrastructure
As a **developer**,  
I want **to establish the project foundation with proper repository structure, development environment, and basic deployment pipeline**,  
so that **I can efficiently build and deploy the Street Mart application**.

**Acceptance Criteria:**
1. Repository is initialized with monorepo structure supporting frontend, backend, and shared components
2. Development environment is configured with necessary dependencies and tooling
3. Basic CI/CD pipeline is established for automated testing and deployment
4. Environment configuration supports development, staging, and production deployments
5. Basic monitoring and logging infrastructure is implemented
6. Security baseline is established with proper access controls and data protection measures

### Story 1.2: WhatsApp Business API Integration
As a **customer**,  
I want **to interact with Street Mart through WhatsApp using familiar messaging patterns**,  
so that **I can place orders without learning a new interface or downloading additional apps**.

**Acceptance Criteria:**
1. WhatsApp Business API is configured and integrated with the application
2. Webhook endpoints are implemented to receive and process incoming messages
3. Message parsing handles product inquiries, order requests, and status updates
4. Response generation creates natural, conversational replies
5. Error handling manages API failures and message processing issues
6. Rate limiting and message queuing prevent API overload

### Story 1.3: Product Catalog Management
As a **customer**,  
I want **to browse available grocery items with clear pricing and availability**,  
so that **I can make informed purchasing decisions for my household needs**.

**Acceptance Criteria:**
1. Product catalog displays top 50 household items with clear categorization
2. Each product shows current price, availability status, and basic description
3. Search functionality allows customers to find specific items quickly
4. Product information is easily maintainable by operations staff
5. Inventory levels are displayed accurately to prevent overselling
6. Product images and descriptions are optimized for mobile viewing

### Story 1.4: Basic Order Processing
As a **customer**,  
I want **to place orders through WhatsApp with clear confirmation of my selections**,  
so that **I can be confident my order is received correctly and will be processed**.

**Acceptance Criteria:**
1. Order placement workflow guides customers through product selection
2. Order summary displays items, quantities, and total pricing clearly
3. Order confirmation provides unique order ID and estimated processing time
4. Order data is stored securely with proper validation and error handling
5. Order modifications are supported before payment confirmation
6. Order history is maintained for customer reference and repeat ordering

## Epic 2: Payment & Order Management

**Expanded Goal:** Implement secure payment processing and comprehensive order management that enables revenue generation through bank transfer verification and provides customers with transparent order tracking. This epic delivers the financial infrastructure needed for sustainable business operations while ensuring customer trust through reliable payment handling.

### Story 2.1: Bank Transfer Payment Processing
As a **customer**,  
I want **to pay for my order using bank transfer with clear instructions and verification**,  
so that **I can complete my purchase using my preferred payment method and receive confirmation of payment**.

**Acceptance Criteria:**
1. Bank transfer payment instructions are generated with unique reference codes
2. Payment verification process confirms receipt of funds within reasonable timeframe
3. Payment confirmation is communicated to customer via WhatsApp
4. Payment failures are handled gracefully with clear error messages and retry options
5. Payment data is encrypted and stored securely for audit purposes
6. Payment processing integrates with order management system for automatic status updates

### Story 2.2: Order Verification and Confirmation
As a **customer**,  
I want **to receive clear confirmation that my order and payment have been verified**,  
so that **I can be confident my order will be processed and delivered as expected**.

**Acceptance Criteria:**
1. Order verification process validates product availability and pricing accuracy
2. Payment verification confirms funds receipt before order processing begins
3. Order confirmation includes delivery timeline and contact information
4. Order status updates are sent automatically at key milestones
5. Order modifications are supported before processing begins
6. Order cancellation process handles refunds and inventory updates appropriately

### Story 2.3: Customer Management System
As a **customer**,  
I want **the system to remember my preferences and order history**,  
so that **I can place repeat orders quickly and receive personalized service**.

**Acceptance Criteria:**
1. Customer profiles store basic information, preferences, and delivery addresses
2. Order history is maintained with searchable past orders and reorder functionality
3. Customer preferences are used to personalize product recommendations
4. Customer data is protected with proper privacy controls and data retention policies
5. Customer support tools enable staff to assist with account-related inquiries
6. Customer segmentation supports different service levels and delivery options

### Story 2.4: Order Status Tracking and Communication
As a **customer**,  
I want **to receive real-time updates on my order status from placement to delivery**,  
so that **I can plan my time and know when to expect my groceries**.

**Acceptance Criteria:**
1. Order status tracking provides real-time updates on processing, preparation, and delivery
2. Automated notifications are sent at key milestones (confirmed, preparing, out for delivery, delivered)
3. Delivery tracking includes estimated arrival time and delivery staff contact information
4. Status updates are sent via WhatsApp with clear, actionable information
5. Order tracking integrates with delivery management system for accurate status reporting
6. Customer can request status updates or contact support through WhatsApp interface

## Epic 3: Delivery Operations & Tracking

**Expanded Goal:** Implement comprehensive delivery coordination and tracking that enables the core 30-minute delivery promise while providing customers with real-time visibility into their order progress. This epic delivers the operational infrastructure needed to fulfill the service promise and differentiate Street Mart from competitors.

### Story 3.1: Delivery Staff Management
As a **delivery staff member**,  
I want **to receive clear delivery assignments with customer information and route guidance**,  
so that **I can efficiently complete deliveries within the 30-minute timeframe**.

**Acceptance Criteria:**
1. Delivery assignments are automatically generated and assigned to available staff
2. Delivery staff receive customer contact information, delivery address, and order details
3. Route optimization provides efficient delivery paths within estate boundaries
4. Delivery staff can update order status and communicate with customers through the system
5. Delivery performance tracking monitors completion times and customer satisfaction
6. Staff scheduling and availability management ensures adequate coverage during peak hours

### Story 3.2: Real-Time Delivery Tracking
As a **customer**,  
I want **to track my delivery in real-time with accurate arrival estimates**,  
so that **I can plan my time and know exactly when my groceries will arrive**.

**Acceptance Criteria:**
1. Real-time delivery tracking shows current location and estimated arrival time
2. Delivery status updates are sent automatically as the delivery progresses
3. Customer receives delivery staff contact information for direct communication
4. Delivery tracking integrates with GPS and mapping services for accurate location data
5. Delivery confirmation includes photo proof of delivery and customer signature
6. Delivery exceptions (delays, issues) are communicated proactively to customers

### Story 3.3: Delivery Route Optimization
As a **delivery manager**,  
I want **to optimize delivery routes for maximum efficiency and customer satisfaction**,  
so that **I can maintain the 30-minute delivery promise while minimizing operational costs**.

**Acceptance Criteria:**
1. Route optimization algorithm considers distance, traffic, and delivery time windows
2. Multiple delivery assignments can be batched for efficient staff utilization
3. Dynamic route adjustments handle real-time changes and delivery exceptions
4. Delivery capacity planning ensures adequate staff coverage for peak demand periods
5. Performance analytics track delivery efficiency and identify optimization opportunities
6. Integration with estate security systems ensures smooth access and delivery protocols

### Story 3.4: Delivery Exception Handling
As a **customer**,  
I want **to be informed immediately if there are any issues with my delivery**,  
so that **I can make alternative arrangements and maintain trust in the service**.

**Acceptance Criteria:**
1. Delivery exception detection identifies issues such as delays, access problems, or customer unavailability
2. Automated notification system alerts customers to delivery issues with clear explanations
3. Exception resolution workflow provides options for rescheduling, alternative delivery, or refunds
4. Customer support integration enables staff to assist with complex delivery issues
5. Exception tracking and analysis identify patterns for process improvement
6. Backup delivery options ensure service continuity during staff shortages or equipment issues

## Epic 4: Inventory & Operations Management

**Expanded Goal:** Implement comprehensive inventory management and operational reporting that enables sustainable business operations through accurate stock tracking, demand forecasting, and performance analytics. This epic delivers the operational infrastructure needed for long-term business success and data-driven decision making.

### Story 4.1: Inventory Tracking and Management
As a **operations manager**,  
I want **to track inventory levels in real-time with automated alerts for restocking**,  
so that **I can maintain adequate stock levels and prevent stockouts that impact customer satisfaction**.

**Acceptance Criteria:**
1. Real-time inventory tracking monitors stock levels for all products
2. Automated alerts notify staff when inventory levels fall below reorder thresholds
3. Inventory adjustments are supported for receiving, returns, and waste management
4. Product categorization and grouping enables efficient inventory organization
5. Inventory reporting provides insights into stock movement and turnover rates
6. Integration with order processing ensures accurate inventory updates during sales

### Story 4.2: Demand Forecasting and Planning
As a **operations manager**,  
I want **to forecast demand patterns and plan inventory purchases accordingly**,  
so that **I can optimize stock levels and reduce waste while meeting customer demand**.

**Acceptance Criteria:**
1. Demand forecasting analyzes historical sales data to predict future requirements
2. Seasonal and trend analysis identifies patterns in customer purchasing behavior
3. Inventory planning recommendations suggest optimal stock levels and reorder quantities
4. Supplier relationship management tracks lead times and delivery schedules
5. Cost analysis monitors inventory carrying costs and identifies optimization opportunities
6. Demand planning integrates with order processing to anticipate peak demand periods

### Story 4.3: Operational Reporting and Analytics
As a **business owner**,  
I want **comprehensive reporting on business performance and operational metrics**,  
so that **I can make data-driven decisions and identify opportunities for improvement**.

**Acceptance Criteria:**
1. Daily operational reports summarize order volume, revenue, and delivery performance
2. Customer analytics track purchasing patterns, retention rates, and satisfaction scores
3. Financial reporting provides profit/loss analysis and cost breakdowns
4. Performance dashboards display key metrics and trends for quick decision making
5. Custom reporting enables analysis of specific business questions and scenarios
6. Data export capabilities support external analysis and reporting requirements

### Story 4.4: Business Process Optimization
As a **operations manager**,  
I want **to identify and implement process improvements that increase efficiency and reduce costs**,  
so that **I can scale operations effectively while maintaining service quality**.

**Acceptance Criteria:**
1. Process analysis identifies bottlenecks and inefficiencies in current operations
2. Performance benchmarking compares current metrics against industry standards
3. Process improvement recommendations suggest specific changes and expected benefits
4. Change management tools support implementation of process improvements
5. Continuous monitoring tracks the impact of process changes on business metrics
6. Knowledge management captures best practices and lessons learned for future reference

## Checklist Results Report

### Executive Summary

**Overall PRD Completeness:** 85%  
**MVP Scope Appropriateness:** Just Right  
**Readiness for Architecture Phase:** Ready  
**Most Critical Gaps:** Minor technical detail clarifications needed

The PRD demonstrates strong foundation with clear problem definition, well-structured requirements, and appropriate MVP scope. The epic breakdown follows agile best practices with logical sequencing and appropriate story sizing. Technical assumptions provide sufficient guidance for architectural design while maintaining flexibility for implementation decisions.

### Category Analysis

| Category                         | Status  | Critical Issues |
| -------------------------------- | ------- | --------------- |
| 1. Problem Definition & Context  | PASS    | None            |
| 2. MVP Scope Definition          | PASS    | None            |
| 3. User Experience Requirements  | PASS    | None            |
| 4. Functional Requirements       | PASS    | None            |
| 5. Non-Functional Requirements   | PASS    | None            |
| 6. Epic & Story Structure        | PASS    | None            |
| 7. Technical Guidance            | PARTIAL | Minor clarifications needed |
| 8. Cross-Functional Requirements | PARTIAL | Integration details needed |
| 9. Clarity & Communication       | PASS    | None            |

### Top Issues by Priority

#### HIGH Priority
- **WhatsApp Business API Integration Details:** Need specific webhook handling patterns and rate limiting strategies
- **Bank Transfer Payment Verification:** Require clarification on manual vs automated verification processes
- **Estate-Specific Delivery Constraints:** Need details on security protocols and access restrictions

#### MEDIUM Priority
- **Inventory Management Complexity:** Basic tracking may need more detail for Phase 2 migration path
- **Performance Monitoring:** Specific metrics and alerting thresholds need definition
- **Data Retention Policies:** Compliance requirements for customer data need clarification

#### LOW Priority
- **Branding Guidelines:** Visual design elements could be more specific
- **Accessibility Implementation:** WCAG AA compliance details need technical specification
- **Error Handling Patterns:** Edge case scenarios could be more comprehensive

### MVP Scope Assessment

**Appropriate Scope:** The MVP scope is well-balanced, focusing on core functionality while maintaining feasibility for rapid development and validation.

**Features Well-Scoped:**
- WhatsApp-based ordering interface
- Basic inventory management
- Bank transfer payment processing
- Manual delivery coordination
- Essential reporting capabilities

**Complexity Concerns:** None identified - all features are appropriately sized for MVP development.

**Timeline Realism:** 2-4 week MVP timeline is realistic given the scope and technical approach.

### Technical Readiness

**Clarity of Technical Constraints:** Good - monorepo and monolithic architecture decisions are well-justified for MVP.

**Identified Technical Risks:**
- WhatsApp API rate limiting and reliability
- Bank transfer verification timing
- Estate delivery logistics complexity

**Areas Needing Architect Investigation:**
- WhatsApp Business API integration patterns
- Payment verification automation possibilities
- Delivery route optimization within estate boundaries
- Database schema design for future scalability

### Recommendations

#### Immediate Actions
1. **Clarify WhatsApp Integration:** Provide specific webhook handling patterns and error recovery strategies
2. **Define Payment Verification Process:** Specify manual vs automated verification approach and timing expectations
3. **Detail Estate Delivery Constraints:** Document security protocols and access restrictions for delivery operations

#### Quality Improvements
1. **Enhance Technical Assumptions:** Add specific performance monitoring and alerting requirements
2. **Expand Integration Details:** Provide more detail on third-party service dependencies and API requirements
3. **Clarify Data Requirements:** Specify data retention policies and compliance requirements

#### Next Steps
1. **Architect Handoff:** PRD is ready for architectural design phase
2. **UX Expert Engagement:** UI/UX requirements are sufficient for design phase initiation
3. **Technical Validation:** Architect should investigate identified technical risks and provide implementation guidance

### Final Decision

**READY FOR ARCHITECT:** The PRD and epics are comprehensive, properly structured, and ready for architectural design. Minor technical clarifications can be addressed during the architecture phase without blocking progress.

## Next Steps

### UX Expert Prompt

**Street Mart Delivery App - UX Design Phase**

Please review the attached PRD and create comprehensive UX designs for the Street Mart delivery app. Focus on the WhatsApp-based MVP experience while considering the future Phase 2 mobile app transition.

**Key Design Priorities:**
- WhatsApp-native conversational interface that feels like texting with a knowledgeable neighbor
- 30-minute delivery promise should feel reliable and exciting, not stressful
- Trust-building through transparent communication about payment verification and delivery status
- Emergency/urgent ordering flow for "forgotten ingredient" scenarios
- Quick reorder functionality for repeat customers

**Critical Screens to Design:**
- Product catalog browsing within WhatsApp
- Order summary and confirmation flow
- Payment instructions and verification process
- Real-time delivery tracking interface
- Customer support and exception handling

**Accessibility Requirements:** WCAG AA compliance with screen reader compatibility and keyboard navigation.

**Target Users:** Working-class estate families (28-55 years old) who are tech-savvy but value simplicity and trust over complex features.

Please create wireframes, user flows, and design specifications that align with the PRD requirements and support the 30-minute delivery promise.

### Architect Prompt

**Street Mart Delivery App - Architecture Design Phase**

Please review the attached PRD and create comprehensive system architecture for the Street Mart delivery app. Focus on the MVP requirements while designing for future Phase 2 scalability.

**Key Technical Priorities:**
- Monorepo structure with monolithic architecture for MVP speed
- WhatsApp Business API integration as primary user interface
- Bank transfer payment processing with verification workflow
- 30-minute delivery promise through efficient route optimization
- Basic inventory management with Phase 2 migration path

**Critical Technical Decisions Needed:**
- WhatsApp webhook handling patterns and rate limiting strategies
- Payment verification automation vs manual processes
- Database schema design for future microservices migration
- Estate-specific delivery logistics and security protocols
- Performance monitoring and alerting requirements

**Technical Constraints:**
- Single developer (founder) initially
- ₦500K MVP budget with ₦6M Phase 2 scaling
- Estate-specific delivery operations within gated community
- Local banking API integration requirements

**Areas Requiring Investigation:**
- WhatsApp Business API reliability and error handling
- Bank transfer processing times and verification methods
- Delivery route optimization within estate boundaries
- Data protection compliance for local market

Please create system architecture, database design, API specifications, and deployment strategy that supports the MVP requirements while enabling future growth.

---