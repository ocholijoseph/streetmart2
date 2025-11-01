#!/usr/bin/env node

const { Pool } = require('pg');

// Test different database connection configurations
const configs = [
  {
    name: 'No SSL',
    ssl: false
  },
  {
    name: 'SSL with rejectUnauthorized: false',
    ssl: { rejectUnauthorized: false }
  },
  {
    name: 'SSL with require: true',
    ssl: { rejectUnauthorized: false, require: true }
  },
  {
    name: 'SSL with full configuration',
    ssl: {
      rejectUnauthorized: false,
      require: true,
      // These are the standard SSL settings for Supabase
      minVersion: 'TLSv1.2'
    }
  }
];

// Test function
async function testConnection(config, name) {
  console.log(`\n🔍 Testing: ${name}`);

  const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    host: process.env.DB_HOST || '172.24.73.79',
    port: process.env.DB_PORT || 54323,
    database: process.env.DB_NAME || 'postgres',
    ssl: config.ssl,
    connectionTimeoutMillis: 5000,
    query_timeout: 5000
  });

  try {
    const res = await pool.query('SELECT version() as version, NOW() as server_time');
    console.log('✅ SUCCESS: Connected successfully!');
    console.log(`   PostgreSQL: ${res.rows[0].version.split(' ')[1]} ${res.rows[0].version.split(' ')[2]}`);
    console.log(`   Server Time: ${res.rows[0].server_time}`);

    // Test basic table creation
    await pool.query(`
      CREATE TABLE IF NOT EXISTS connection_test (
        id SERIAL PRIMARY KEY,
        created_at TIMESTAMP DEFAULT NOW(),
        message TEXT
      )
    `);

    await pool.query(`
      INSERT INTO connection_test (message)
      VALUES ('Database connection test - ' + NOW())
    `);

    const testResult = await pool.query('SELECT COUNT(*) as count FROM connection_test');
    console.log(`   Test Table Records: ${testResult.rows[0].count}`);

    return true;
  } catch (error) {
    console.log(`❌ FAILED: ${error.message}`);
    return false;
  } finally {
    await pool.end();
  }
}

// Main execution
async function main() {
  console.log('🚀 Testing Supabase Database Connection');
  console.log('===========================================');
  console.log(`Host: ${process.env.DB_HOST || '172.24.73.79'}`);
  console.log(`Port: ${process.env.DB_PORT || '54323'}`);
  console.log(`Database: ${process.env.DB_NAME || 'postgres'}`);
  console.log(`User: ${process.env.DB_USER || 'postgres'}`);

  let successfulConnection = null;

  for (const config of configs) {
    const success = await testConnection(config, config.name);
    if (success && !successfulConnection) {
      successfulConnection = config.name;
    }
  }

  console.log('\n📊 SUMMARY');
  console.log('===========================================');

  if (successfulConnection) {
    console.log(`✅ Working configuration: ${successfulConnection}`);
    console.log('\n📝 To use this configuration, update your database.ts:');
    console.log(`   ssl: ${JSON.stringify(configs.find(c => c.name === successfulConnection).ssl)}`);
  } else {
    console.log('❌ No configuration worked. Please check:');
    console.log('   1. Supabase is running and accessible');
    console.log('   2. Host and port are correct');
    console.log('   3. Database credentials are correct');
    console.log('   4. No firewall blocking the connection');
    console.log('   5. SSL certificate configuration');
  }
}

// Load environment variables
require('dotenv').config();

main().catch(console.error);