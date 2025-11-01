import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInitialTables1701234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create customers table
    await queryRunner.query(`
      CREATE TABLE customers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        whatsapp_number VARCHAR(20) NOT NULL UNIQUE,
        display_name VARCHAR(255),
        default_address_id UUID,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create addresses table
    await queryRunner.query(`
      CREATE TABLE addresses (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id UUID NOT NULL REFERENCES customers(id),
        raw_address TEXT NOT NULL,
        zone_id VARCHAR(50),
        latitude DECIMAL(10,6),
        longitude DECIMAL(10,6),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Add foreign key after addresses table is created
    await queryRunner.query(`
      ALTER TABLE customers
        ADD CONSTRAINT fk_customers_default_address
        FOREIGN KEY (default_address_id) REFERENCES addresses(id);
    `);

    // Create products table
    await queryRunner.query(`
      CREATE TABLE products (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sku VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price_cents INTEGER NOT NULL,
        category VARCHAR(100),
        image_url VARCHAR(255),
        stock_level INTEGER NOT NULL DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        low_stock_threshold INTEGER,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create orders table with order status enum
    await queryRunner.query(`
      CREATE TYPE order_status_enum AS ENUM (
        'placed',
        'pending_payment',
        'paid',
        'preparing',
        'out_for_delivery',
        'delivered',
        'cancelled'
      );

      CREATE TABLE orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_number VARCHAR(50) NOT NULL UNIQUE,
        customer_id UUID NOT NULL REFERENCES customers(id),
        address_id UUID NOT NULL REFERENCES addresses(id),
        subtotal_cents INTEGER NOT NULL,
        transport_charge_cents INTEGER NOT NULL,
        total_cents INTEGER NOT NULL,
        status order_status_enum NOT NULL DEFAULT 'placed',
        metadata JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create order_items table
    await queryRunner.query(`
      CREATE TABLE order_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL REFERENCES orders(id),
        product_id UUID NOT NULL REFERENCES products(id),
        quantity INTEGER NOT NULL,
        price INTEGER NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create payments table with payment status enum
    await queryRunner.query(`
      CREATE TYPE payment_status_enum AS ENUM (
        'pending',
        'verified',
        'failed',
        'refunded'
      );

      CREATE TABLE payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL REFERENCES orders(id) UNIQUE,
        reference_code VARCHAR(100) NOT NULL UNIQUE,
        amount_cents INTEGER NOT NULL,
        status payment_status_enum NOT NULL DEFAULT 'pending',
        verified_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create deliveries table with delivery status enum
    await queryRunner.query(`
      CREATE TYPE delivery_status_enum AS ENUM (
        'assigned',
        'enroute',
        'arriving',
        'delivered',
        'failed'
      );

      CREATE TABLE deliveries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL REFERENCES orders(id) UNIQUE,
        zone_id VARCHAR(50) NOT NULL,
        driver_id UUID,
        eta TIMESTAMP WITH TIME ZONE,
        status delivery_status_enum NOT NULL DEFAULT 'assigned',
        proof_photo_url VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes
    await queryRunner.query(`
      CREATE INDEX idx_customers_whatsapp ON customers(whatsapp_number);
      CREATE INDEX idx_addresses_customer ON addresses(customer_id);
      CREATE INDEX idx_addresses_zone ON addresses(zone_id);
      CREATE INDEX idx_products_category ON products(category);
      CREATE INDEX idx_orders_customer ON orders(customer_id);
      CREATE INDEX idx_orders_status ON orders(status);
      CREATE INDEX idx_order_items_order ON order_items(order_id);
      CREATE INDEX idx_order_items_product ON order_items(product_id);
      CREATE INDEX idx_payments_order ON payments(order_id);
      CREATE INDEX idx_payments_status ON payments(status);
      CREATE INDEX idx_deliveries_order ON deliveries(order_id);
      CREATE INDEX idx_deliveries_status ON deliveries(status);
      CREATE INDEX idx_deliveries_zone ON deliveries(zone_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS idx_deliveries_zone');
    await queryRunner.query('DROP INDEX IF EXISTS idx_deliveries_status');
    await queryRunner.query('DROP INDEX IF EXISTS idx_deliveries_order');
    await queryRunner.query('DROP INDEX IF EXISTS idx_payments_status');
    await queryRunner.query('DROP INDEX IF EXISTS idx_payments_order');
    await queryRunner.query('DROP INDEX IF EXISTS idx_order_items_product');
    await queryRunner.query('DROP INDEX IF EXISTS idx_order_items_order');
    await queryRunner.query('DROP INDEX IF EXISTS idx_orders_status');
    await queryRunner.query('DROP INDEX IF EXISTS idx_orders_customer');
    await queryRunner.query('DROP INDEX IF EXISTS idx_products_category');
    await queryRunner.query('DROP INDEX IF EXISTS idx_addresses_zone');
    await queryRunner.query('DROP INDEX IF EXISTS idx_addresses_customer');
    await queryRunner.query('DROP INDEX IF EXISTS idx_customers_whatsapp');

    await queryRunner.query('DROP TABLE IF EXISTS deliveries');
    await queryRunner.query('DROP TYPE IF EXISTS delivery_status_enum');
    await queryRunner.query('DROP TABLE IF EXISTS payments');
    await queryRunner.query('DROP TYPE IF EXISTS payment_status_enum');
    await queryRunner.query('DROP TABLE IF EXISTS order_items');
    await queryRunner.query('DROP TABLE IF EXISTS orders');
    await queryRunner.query('DROP TYPE IF EXISTS order_status_enum');
    await queryRunner.query('ALTER TABLE customers DROP CONSTRAINT IF EXISTS fk_customers_default_address');
    await queryRunner.query('DROP TABLE IF EXISTS addresses');
    await queryRunner.query('DROP TABLE IF EXISTS products');
    await queryRunner.query('DROP TABLE IF EXISTS customers');
  }
}