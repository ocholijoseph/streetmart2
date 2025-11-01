-- Street Mart Database Schema
-- PostgreSQL Database Setup for WhatsApp Grocery Ordering System

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE payment_status AS ENUM ('pending', 'verified', 'failed', 'refunded');
CREATE TYPE order_status AS ENUM ('pending_payment', 'payment_verified', 'preparing', 'ready_for_delivery', 'in_delivery', 'delivered', 'cancelled');
CREATE TYPE delivery_status AS ENUM ('assigned', 'picked_up', 'in_transit', 'nearby', 'delivered', 'failed');
CREATE TYPE user_role AS ENUM ('customer', 'staff', 'admin');

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  category VARCHAR(100) NOT NULL,
  sku VARCHAR(100) UNIQUE,
  stock_quantity INTEGER DEFAULT 0 CHECK (stock_quantity >= 0),
  image_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Customers table (WhatsApp users)
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  whatsapp_number VARCHAR(20),
  name VARCHAR(255),
  email VARCHAR(255),
  role user_role DEFAULT 'customer',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number VARCHAR(20) UNIQUE NOT NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  status order_status DEFAULT 'pending_payment',
  items JSONB NOT NULL, -- JSON array of products with quantities
  delivery_address JSONB NOT NULL, -- JSON object with address details
  special_instructions TEXT,
  estimated_delivery_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  reference_code VARCHAR(50) UNIQUE NOT NULL,
  status payment_status DEFAULT 'pending',
  payment_method VARCHAR(50) DEFAULT 'bank_transfer',
  bank_name VARCHAR(100),
  bank_account VARCHAR(50),
  transaction_reference VARCHAR(100),
  verified_at TIMESTAMP WITH TIME ZONE,
  verified_by UUID REFERENCES customers(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Delivery staff table
CREATE TABLE IF NOT EXISTS delivery_staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  whatsapp_number VARCHAR(20),
  vehicle_type VARCHAR(50) DEFAULT 'motorcycle',
  license_plate VARCHAR(20),
  status VARCHAR(20) DEFAULT 'available', -- available, busy, offline, on_break
  location JSONB, -- JSON with lat, lng coordinates
  total_deliveries INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Delivery assignments table
CREATE TABLE IF NOT EXISTS delivery_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES delivery_staff(id) ON DELETE CASCADE,
  status delivery_status DEFAULT 'assigned',
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  picked_up_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  failed_reason TEXT,
  customer_rating INTEGER CHECK (customer_rating >= 1 AND customer_rating <= 5),
  customer_feedback TEXT,
  notes TEXT
);

-- Delivery zones table
CREATE TABLE IF NOT EXISTS delivery_zones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  zone_id VARCHAR(20) UNIQUE NOT NULL, -- e.g., Z1, Z2, etc.
  description TEXT,
  coordinates JSONB, -- Polygon coordinates for zone boundaries
  base_delivery_fee_cents INTEGER DEFAULT 1000,
  estimated_delivery_minutes INTEGER DEFAULT 30,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL, -- order_confirmed, payment_verified, out_for_delivery, etc.
  title VARCHAR(255),
  message TEXT NOT NULL,
  whatsapp_message_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'sent', -- sent, delivered, read, failed
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  delivered_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE
);

-- Audit trail table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES customers(id),
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(100),
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone_number);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference_code);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_delivery_staff_status ON delivery_staff(status);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_order ON delivery_assignments(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_staff ON delivery_assignments(staff_id);
CREATE INDEX IF NOT EXISTS idx_notifications_customer ON notifications(customer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_order ON notifications(order_id);

-- Create trigger function to update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_delivery_staff_updated_at BEFORE UPDATE ON delivery_staff
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_delivery_zones_updated_at BEFORE UPDATE ON delivery_zones
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default data
INSERT INTO delivery_zones (name, zone_id, description, base_delivery_fee_cents, estimated_delivery_minutes) VALUES
('Phase 1', 'Z1', 'Phase 1 Estate Area', 1000, 30),
('Phase 2', 'Z2', 'Phase 2 Estate Area', 1200, 35),
('Phase 3', 'Z3', 'Phase 3 Estate Area', 1500, 40)
ON CONFLICT (zone_id) DO NOTHING;

-- Insert sample products
INSERT INTO products (name, description, price_cents, category, sku, stock_quantity, is_active) VALUES
('Royal Stallion Rice', 'Premium quality 50kg bag of parboiled rice', 25000, 'grains', 'RICE-001', 50, true),
('Gino Olive Oil', 'Extra virgin olive oil 1L bottle', 4500, 'cooking_oils', 'OIL-001', 30, true),
('Fresh Tomatoes', 'Fresh locally sourced tomatoes 1kg', 1200, 'vegetables', 'TOM-001', 100, true),
('Sliced Bread', 'Fresh soft white bread 1 loaf', 800, 'bakery', 'BRD-001', 40, true),
('Fresh Eggs', 'Farm-fresh eggs 12 pieces', 1500, 'dairy_eggs', 'EGG-001', 60, true),
('Dano Milk', 'Full cream milk powder 1kg', 2800, 'dairy_eggs', 'MLK-001', 25, true),
('Golden Penny Pasta', 'Italian style pasta 500g', 900, 'grains', 'PST-001', 35, true),
('Indomie Noodles', 'Instant noodles pack of 5', 500, 'instant_foods', 'NOO-001', 200, true),
('Maggi Seasoning', 'Classic seasoning cubes 10 pack', 300, 'seasonings', 'SNS-001', 150, true),
('Peak Milk', 'Sweetened condensed milk 170g', 450, 'dairy_eggs', 'CMK-001', 80, true)
ON CONFLICT (sku) DO NOTHING;

-- Insert sample delivery staff
INSERT INTO delivery_staff (name, phone_number, whatsapp_number, vehicle_type, license_plate, status, total_deliveries, rating) VALUES
('Ahmed Ibrahim', '+2348012345671', '+2348012345671', 'motorcycle', 'LAG-AB-1234', 'available', 45, 4.8),
('Fatima Bello', '+2348012345672', '+2348012345672', 'motorcycle', 'LAG-XY-5678', 'available', 32, 4.9),
('Michael Okafor', '+2348012345673', '+2348012345673', 'bicycle', 'LAG-CD-9012', 'on_break', 28, 4.7),
('Grace Adekunle', '+2348012345674', '+2348012345674', 'motorcycle', 'LAG-EF-3456', 'busy', 51, 4.9),
('John Emeka', '+2348012345675', '+2348012345675', 'motorcycle', 'LAG-GH-7890', 'available', 38, 4.6)
ON CONFLICT (phone_number) DO NOTHING;

-- Create function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT AS $$
DECLARE
    result TEXT;
BEGIN
    SELECT 'ORD-' || TO_CHAR(NOW(), 'YYYY-MM-DD') || '-' || LPAD(NEXTVAL('order_number_seq')::TEXT, 4, '0')
    INTO result;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create sequence for order numbers
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

-- Grant permissions to postgres user (for local development)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;

-- Create view for active orders summary
CREATE OR REPLACE VIEW active_orders_summary AS
SELECT
    o.id,
    o.order_number,
    o.total_cents,
    o.status,
    o.created_at,
    c.phone_number as customer_phone,
    c.name as customer_name,
    COALESCE(p.status::text, 'NO_PAYMENT') as payment_status,
    COALESCE(da.staff_id::text, 'NOT_ASSIGNED') as assigned_staff
FROM orders o
LEFT JOIN customers c ON o.customer_id = c.id
LEFT JOIN payments p ON o.id = p.order_id
LEFT JOIN delivery_assignments da ON o.id = da.order_id
WHERE o.status NOT IN ('delivered', 'cancelled');

-- Create view for delivery staff performance
CREATE OR REPLACE VIEW delivery_staff_performance AS
SELECT
    ds.id,
    ds.name,
    ds.phone_number,
    ds.vehicle_type,
    ds.status,
    ds.total_deliveries,
    ds.rating,
    COUNT(da.id) FILTER (WHERE da.status = 'delivered' AND da.delivered_at >= NOW() - INTERVAL '7 days') as weekly_deliveries,
    AVG(da.customer_rating) FILTER (WHERE da.customer_rating IS NOT NULL) as average_rating
FROM delivery_staff ds
LEFT JOIN delivery_assignments da ON ds.id = da.staff_id
GROUP BY ds.id, ds.name, ds.phone_number, ds.vehicle_type, ds.status, ds.total_deliveries, ds.rating;

COMMIT;