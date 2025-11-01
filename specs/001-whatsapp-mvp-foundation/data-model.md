# Data Model: WhatsApp MVP Foundation

**Date**: 2025-10-28  
**Feature**: WhatsApp MVP Foundation  
**Purpose**: Define entities, relationships, and validation rules for the WhatsApp ordering system

## Entity Overview

The system consists of 7 core entities that support the WhatsApp-based grocery ordering and delivery workflow:

1. **Customer** - User profile and contact information
2. **Product** - Grocery items available for ordering
3. **Order** - Customer orders with items and status
4. **OrderItem** - Individual products within an order
5. **Payment** - Payment transactions and verification
6. **Delivery** - Delivery tracking and status
7. **Reservation** - Temporary inventory holds during payment

## Entity Definitions

### Customer

Represents a registered customer in the system, identified by their WhatsApp phone number.

**Fields**:
- `id` (UUID, Primary Key) - Unique customer identifier
- `phone` (String, Unique, Indexed) - WhatsApp phone number in E.164 format
- `name` (String, Required) - Customer's full name
- `email` (String, Optional) - Customer's email address
- `created_at` (Timestamp) - Account creation timestamp
- `updated_at` (Timestamp) - Last profile update timestamp
- `is_active` (Boolean, Default: true) - Account status

**Validation Rules**:
- Phone number must be valid E.164 format
- Name must be at least 2 characters long
- Email must be valid format if provided

**Relationships**:
- One-to-Many with Order (customer has many orders)
- One-to-Many with Address (customer has many delivery addresses)

### Address

Delivery addresses associated with customers, mapped to delivery zones.

**Fields**:
- `id` (UUID, Primary Key) - Unique address identifier
- `customer_id` (UUID, Foreign Key) - Associated customer
- `label` (String, Required) - Address label (e.g., "Home", "Office")
- `street_address` (String, Required) - Street address line
- `landmark` (String, Optional) - Nearby landmark for easier location
- `zone_id` (String, Required) - Delivery zone identifier (Z1-Z6)
- `is_default` (Boolean, Default: false) - Default delivery address
- `created_at` (Timestamp) - Address creation timestamp
- `updated_at` (Timestamp) - Last update timestamp

**Validation Rules**:
- Zone ID must be one of: Z1, Z2, Z3, Z4, Z5, Z6
- Street address must be at least 5 characters long
- Only one address can be marked as default per customer

**Relationships**:
- Many-to-One with Customer (address belongs to customer)
- One-to-Many with Order (address used in many orders)

### Product

Grocery items available for ordering through WhatsApp.

**Fields**:
- `id` (UUID, Primary Key) - Unique product identifier
- `name` (String, Required, Indexed) - Product name
- `description` (Text, Optional) - Product description
- `category` (String, Required, Indexed) - Product category
- `price_cents` (Integer, Required) - Price in cents (₦)
- `stock_level` (Integer, Required, Default: 0) - Current inventory count
- `low_stock_threshold` (Integer, Required, Default: 5) - Alert threshold
- `is_active` (Boolean, Required, Default: true) - Product availability
- `image_url` (String, Optional) - Product image URL
- `created_at` (Timestamp) - Product creation timestamp
- `updated_at` (Timestamp) - Last update timestamp

**Validation Rules**:
- Price must be positive
- Stock level cannot be negative
- Category must be from predefined list
- Name must be at least 2 characters long

**Relationships**:
- One-to-Many with OrderItem (product appears in many order items)
- One-to-Many with Reservation (product can be reserved)

### Order

Customer orders containing multiple products and associated payment/delivery information.

**Fields**:
- `id` (UUID, Primary Key) - Unique order identifier
- `customer_id` (UUID, Foreign Key, Indexed) - Ordering customer
- `address_id` (UUID, Foreign Key) - Delivery address
- `status` (Enum, Required, Indexed) - Order status
- `subtotal_cents` (Integer, Required) - Subtotal before fees
- `transport_fee_cents` (Integer, Required) - Delivery fee (₦1,000 if subtotal < ₦2,000)
- `total_cents` (Integer, Required) - Total amount including fees
- `order_notes` (Text, Optional) - Customer order notes
- `created_at` (Timestamp) - Order creation timestamp
- `updated_at` (Timestamp) - Last status update timestamp

**Status Values**:
- `draft` - Order being created
- `pending_payment` - Awaiting payment verification
- `paid` - Payment verified, preparing for delivery
- `preparing` - Order being prepared
- `out_for_delivery` - Order with delivery staff
- `delivered` - Order successfully delivered
- `cancelled` - Order cancelled (before payment only)
- `failed` - Order failed (payment or delivery issues)

**Validation Rules**:
- Total must equal subtotal plus transport fee
- Transport fee is ₦1,000 if subtotal < ₦2,000, otherwise ₦0
- Status transitions must follow valid workflow
- Cancellation only allowed before payment verification

**Relationships**:
- Many-to-One with Customer (order belongs to customer)
- One-to-One with Address (order delivered to one address)
- One-to-Many with OrderItem (order contains many items)
- One-to-One with Payment (order has one payment)
- One-to-One with Delivery (order has one delivery)

### OrderItem

Individual products within an order with quantity and pricing.

**Fields**:
- `id` (UUID, Primary Key) - Unique order item identifier
- `order_id` (UUID, Foreign Key) - Associated order
- `product_id` (UUID, Foreign Key) - Associated product
- `quantity` (Integer, Required) - Number of units ordered
- `unit_price_cents` (Integer, Required) - Price per unit at time of order
- `total_price_cents` (Integer, Required) - Total price (quantity × unit_price)
- `created_at` (Timestamp) - Item creation timestamp

**Validation Rules**:
- Quantity must be positive
- Unit price must match product price at time of order
- Total price must equal quantity × unit_price

**Relationships**:
- Many-to-One with Order (item belongs to order)
- Many-to-One with Product (item references product)

### Payment

Payment transactions associated with orders, including verification status.

**Fields**:
- `id` (UUID, Primary Key) - Unique payment identifier
- `order_id` (UUID, Foreign Key, Unique) - Associated order
- `reference_code` (String, Unique, Encrypted) - Bank transfer reference
- `amount_cents` (Integer, Required, Encrypted) - Payment amount
- `status` (Enum, Required, Indexed) - Payment status
- `verified_at` (Timestamp, Optional) - Payment verification timestamp
- `verified_by` (String, Optional) - Staff member who verified payment
- `verification_notes` (Text, Optional) - Verification notes
- `created_at` (Timestamp) - Payment creation timestamp
- `updated_at` (Timestamp) - Last status update timestamp

**Status Values**:
- `pending` - Awaiting payment verification
- `verified` - Payment verified and confirmed
- `rejected` - Payment rejected (insufficient amount, wrong reference)
- `expired` - Payment window expired (10 minutes)

**Validation Rules**:
- Reference code must be unique
- Amount must match order total
- Verification must occur within 10-minute window
- Status changes must be audited

**Relationships**:
- One-to-One with Order (payment belongs to one order)

### Delivery

Delivery tracking information for orders, including status and ETA.

**Fields**:
- `id` (UUID, Primary Key) - Unique delivery identifier
- `order_id` (UUID, Foreign Key, Unique) - Associated order
- `status` (Enum, Required, Indexed) - Delivery status
- `staff_id` (String, Optional) - Assigned delivery staff identifier
- `eta_minutes` (Integer, Optional) - Estimated delivery time in minutes
- `actual_delivery_time` (Timestamp, Optional) - Actual delivery completion
- `delivery_notes` (Text, Optional) - Delivery notes for customer
- `created_at` (Timestamp) - Delivery creation timestamp
- `updated_at` (Timestamp) - Last status update timestamp

**Status Values**:
- `pending` - Awaiting assignment
- `assigned` - Staff assigned, preparing pickup
- `picked_up` - Order picked up from store
- `in_transit` - Order in transit to customer
- `delivered` - Order successfully delivered
- `failed` - Delivery failed (customer unavailable, address issues)

**Validation Rules**:
- ETA must be calculated based on zone and current load
- Status transitions must follow valid workflow
- Actual delivery time must be recorded when status changes to delivered

**Relationships**:
- One-to-One with Order (delivery belongs to one order)

### Reservation

Temporary inventory holds during the payment verification window.

**Fields**:
- `id` (UUID, Primary Key) - Unique reservation identifier
- `product_id` (UUID, Foreign Key) - Reserved product
- `order_id` (UUID, Foreign Key, Unique) - Associated order
- `quantity` (Integer, Required) - Number of units reserved
- `expires_at` (Timestamp, Required) - Reservation expiration time
- `created_at` (Timestamp) - Reservation creation timestamp

**Validation Rules**:
- Expiration time must be 10 minutes after creation
- Quantity cannot exceed available stock
- Only one reservation per order

**Relationships**:
- Many-to-One with Product (reservation belongs to product)
- One-to-One with Order (reservation belongs to one order)

## Entity Relationships Diagram

```
Customer (1) -----> (N) Order
    |                     |
    |                     | (1)
    |                     v
    | (N)              Address (1)
    v                     |
OrderItem (N) <-----------+
    |
    | (N)
    v
Product (1) <----> (N) Reservation
    |
    | (1)
    v
Payment (1) <----> Order (1)
    |
    | (1)
    v
Delivery (1) <----> Order (1)
```

## Data Integrity Constraints

### Business Rules

1. **Order Total Calculation**: `total_cents = subtotal_cents + transport_fee_cents`
2. **Transport Fee**: `transport_fee_cents = 1000` if `subtotal_cents < 2000`, otherwise `0`
3. **Payment Window**: Payments must be verified within 10 minutes of order creation
4. **Stock Management**: Product stock cannot go negative
5. **Reservation Expiry**: Reservations automatically expire after 10 minutes
6. **Order Cancellation**: Orders can only be cancelled before payment verification

### Database Constraints

1. **Unique Constraints**:
   - Customer.phone
   - Payment.reference_code
   - Payment.order_id
   - Delivery.order_id
   - Reservation.order_id

2. **Foreign Key Constraints**:
   - All relationships properly enforced with CASCADE/RESTRICT rules
   - Orders cannot be deleted if they have payments or deliveries

3. **Check Constraints**:
   - Product.price_cents > 0
   - Product.stock_level >= 0
   - OrderItem.quantity > 0
   - Order.total_cents >= 0

## Indexing Strategy

### Primary Indexes
- All primary key fields (UUID)

### Secondary Indexes
- Customer.phone (for WhatsApp lookup)
- Product.category (for catalog browsing)
- Product.is_active (for active product filtering)
- Order.customer_id (for customer order history)
- Order.status (for order processing queues)
- Payment.status (for payment verification queue)
- Delivery.status (for delivery tracking)
- Reservation.expires_at (for reservation cleanup)

### Composite Indexes
- (Order.customer_id, Order.created_at) - Customer order history with sorting
- (Product.category, Product.is_active) - Active products by category
- (Order.status, Order.created_at) - Order processing with time-based priority

## Data Migration Strategy

### Initial Data Load
1. Load product catalog with top 50 household items
2. Define delivery zones (Z1-Z6) with base ETA times
3. Create system user for payment verification
4. Set up default WhatsApp message templates

### Ongoing Maintenance
1. Daily reservation cleanup job (expired reservations)
2. Product stock updates from inventory system
3. Zone configuration updates as estate expands
4. WhatsApp template updates as needed

## Security Considerations

### Field-Level Encryption
- Payment.reference_code (encrypted at rest)
- Payment.amount_cents (encrypted at rest)
- Customer.phone (encrypted at rest)

### Audit Trail
- All payment state transitions logged with actor and timestamp
- Order status changes tracked with reason codes
- Delivery status updates with staff identification

### Access Control
- Payment verification requires operations role
- Delivery assignment requires delivery staff role
- Customer data access restricted to authorized personnel
