import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialModels1698480000000 implements MigrationInterface {
    name = 'InitialModels1698480000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create Product table
        await queryRunner.query(`
            CREATE TABLE "product" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "name" varchar NOT NULL,
                "description" text,
                "price" decimal(10,2) NOT NULL,
                "stock" integer NOT NULL DEFAULT 0,
                "active" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now()
            )
        `);

        // Create Customer table
        await queryRunner.query(`
            CREATE TABLE "customer" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "phone_number" varchar NOT NULL UNIQUE,
                "name" varchar,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now()
            )
        `);

        // Create Address table
        await queryRunner.query(`
            CREATE TABLE "address" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "customer_id" uuid NOT NULL,
                "zone" varchar NOT NULL,
                "street_address" text NOT NULL,
                "building" varchar,
                "apartment" varchar,
                "landmark" varchar,
                "active" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_customer_address" FOREIGN KEY ("customer_id") 
                    REFERENCES "customer"("id") ON DELETE CASCADE
            )
        `);

        // Create Order table
        await queryRunner.query(`
            CREATE TABLE "order" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "customer_id" uuid NOT NULL,
                "address_id" uuid NOT NULL,
                "total_amount" decimal(10,2) NOT NULL,
                "transport_charge" decimal(10,2) NOT NULL DEFAULT 0,
                "status" varchar NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_customer_order" FOREIGN KEY ("customer_id") 
                    REFERENCES "customer"("id"),
                CONSTRAINT "fk_address_order" FOREIGN KEY ("address_id") 
                    REFERENCES "address"("id")
            )
        `);

        // Create OrderItem table
        await queryRunner.query(`
            CREATE TABLE "order_item" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "order_id" uuid NOT NULL,
                "product_id" uuid NOT NULL,
                "quantity" integer NOT NULL,
                "price" decimal(10,2) NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_order_item" FOREIGN KEY ("order_id") 
                    REFERENCES "order"("id") ON DELETE CASCADE,
                CONSTRAINT "fk_product_item" FOREIGN KEY ("product_id") 
                    REFERENCES "product"("id")
            )
        `);

        // Create Payment table
        await queryRunner.query(`
            CREATE TABLE "payment" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "order_id" uuid NOT NULL UNIQUE,
                "amount" decimal(10,2) NOT NULL,
                "reference" varchar NOT NULL UNIQUE,
                "status" varchar NOT NULL,
                "verified_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_order_payment" FOREIGN KEY ("order_id") 
                    REFERENCES "order"("id") ON DELETE CASCADE
            )
        `);

        // Create Delivery table
        await queryRunner.query(`
            CREATE TABLE "delivery" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "order_id" uuid NOT NULL UNIQUE,
                "status" varchar NOT NULL,
                "estimated_delivery_time" TIMESTAMP,
                "actual_delivery_time" TIMESTAMP,
                "zone" varchar NOT NULL,
                "notes" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_order_delivery" FOREIGN KEY ("order_id") 
                    REFERENCES "order"("id") ON DELETE CASCADE
            )
        `);

        // Create Reservation table
        await queryRunner.query(`
            CREATE TABLE "reservation" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "product_id" uuid NOT NULL,
                "order_id" uuid NOT NULL,
                "quantity" integer NOT NULL,
                "expires_at" TIMESTAMP NOT NULL,
                "status" varchar NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_product_reservation" FOREIGN KEY ("product_id") 
                    REFERENCES "product"("id"),
                CONSTRAINT "fk_order_reservation" FOREIGN KEY ("order_id") 
                    REFERENCES "order"("id") ON DELETE CASCADE
            )
        `);

        // Create indexes
        await queryRunner.query(`
            CREATE INDEX "idx_product_active" ON "product"("active");
            CREATE INDEX "idx_customer_phone" ON "customer"("phone_number");
            CREATE INDEX "idx_address_customer" ON "address"("customer_id", "active");
            CREATE INDEX "idx_order_customer" ON "order"("customer_id", "status");
            CREATE INDEX "idx_order_created" ON "order"("created_at");
            CREATE INDEX "idx_payment_reference" ON "payment"("reference");
            CREATE INDEX "idx_payment_status" ON "payment"("status");
            CREATE INDEX "idx_delivery_status" ON "delivery"("status");
            CREATE INDEX "idx_reservation_expires" ON "reservation"("expires_at");
            CREATE INDEX "idx_reservation_status" ON "reservation"("status");
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX "idx_reservation_status"`);
        await queryRunner.query(`DROP INDEX "idx_reservation_expires"`);
        await queryRunner.query(`DROP INDEX "idx_delivery_status"`);
        await queryRunner.query(`DROP INDEX "idx_payment_status"`);
        await queryRunner.query(`DROP INDEX "idx_payment_reference"`);
        await queryRunner.query(`DROP INDEX "idx_order_created"`);
        await queryRunner.query(`DROP INDEX "idx_order_customer"`);
        await queryRunner.query(`DROP INDEX "idx_address_customer"`);
        await queryRunner.query(`DROP INDEX "idx_customer_phone"`);
        await queryRunner.query(`DROP INDEX "idx_product_active"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE "reservation"`);
        await queryRunner.query(`DROP TABLE "delivery"`);
        await queryRunner.query(`DROP TABLE "payment"`);
        await queryRunner.query(`DROP TABLE "order_item"`);
        await queryRunner.query(`DROP TABLE "order"`);
        await queryRunner.query(`DROP TABLE "address"`);
        await queryRunner.query(`DROP TABLE "customer"`);
        await queryRunner.query(`DROP TABLE "product"`);
    }
}