#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// Load environment variables
require('dotenv').config();

async function setupDatabase() {
  console.log('🚀 Setting up Street Mart Database Schema');
  console.log('==========================================');

  const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    ssl: false,
  });

  try {
    // Read SQL file
    const sqlFile = path.join(__dirname, 'create-schema.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');

    console.log('📁 Reading schema file:', sqlFile);
    console.log(`📝 SQL file size: ${(sql.length / 1024).toFixed(2)} KB`);

    // Execute SQL
    console.log('\n⚡ Creating database schema...');
    const result = await pool.query(sql);

    console.log('✅ Database schema created successfully!');

    // Verify creation
    console.log('\n🔍 Verifying table creation...');
    const tables = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    console.log(`📊 Created ${tables.rows.length} tables:`);
    tables.rows.forEach(row => {
      console.log(`   ✓ ${row.table_name}`);
    });

    // Check if sample data was inserted
    console.log('\n🔍 Verifying sample data...');

    const productCount = await pool.query('SELECT COUNT(*) as count FROM products');
    console.log(`🛍️ Products: ${productCount.rows[0].count} sample records`);

    const staffCount = await pool.query('SELECT COUNT(*) as count FROM delivery_staff');
    console.log(`🚚 Delivery Staff: ${staffCount.rows[0].count} sample records`);

    const zoneCount = await pool.query('SELECT COUNT(*) as count FROM delivery_zones');
    console.log(`📍 Delivery Zones: ${zoneCount.rows[0].count} sample records`);

    // Test a basic query
    console.log('\n🧪 Testing database functionality...');
    const testQuery = await pool.query(`
      SELECT
        p.name,
        p.price_cents,
        p.category,
        dz.zone_id,
        dz.base_delivery_fee_cents
      FROM products p
      CROSS JOIN delivery_zones dz
      WHERE p.is_active = true AND dz.is_active = true
      LIMIT 3
    `);

    console.log('✅ Sample query results:');
    testQuery.rows.forEach(row => {
      console.log(`   ${row.name} (${row.category}) - Zone ${row.zone_id}`);
    });

    console.log('\n🎉 Database setup completed successfully!');
    console.log('\n📋 Database Summary:');
    console.log(`   • Host: ${process.env.DB_HOST}:${process.env.DB_PORT}`);
    console.log(`   • Database: ${process.env.DB_NAME}`);
    console.log(`   • User: ${process.env.DB_USER}`);
    console.log(`   • Tables: ${tables.rows.length}`);
    console.log(`   • Sample Products: ${productCount.rows[0].count}`);
    console.log(`   • Delivery Staff: ${staffCount.rows[0].count}`);
    console.log(`   • Delivery Zones: ${zoneCount.rows[0].count}`);

  } catch (error) {
    console.error('❌ Database setup failed:', error.message);

    if (error.detail) {
      console.error('   Details:', error.detail);
    }

    console.error('\n🔧 Troubleshooting:');
    console.error('1. Check if Supabase is running: docker ps | grep supabase');
    console.error('2. Verify connection parameters in .env file');
    console.error('3. Ensure postgres user has sufficient privileges');
    console.error('4. Check if PostgreSQL is accessible on the specified port');

    process.exit(1);
  } finally {
    await pool.end();
  }
}

setupDatabase().catch(console.error);