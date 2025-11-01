#!/usr/bin/env node

const { Pool } = require('pg');

// Common Supabase local configuration patterns
const configs = [
  {
    name: 'Standard PostgreSQL 54323',
    host: '172.24.73.79',
    port: 54323,
    database: 'postgres',
    user: 'postgres',
    password: 'postgres',
    ssl: false
  },
  {
    name: 'Supabase with SSL',
    host: '172.24.73.79',
    port: 54323,
    database: 'postgres',
    user: 'postgres',
    password: 'postgres',
    ssl: { rejectUnauthorized: false }
  },
  {
    name: 'Supabase Port 54322',
    host: '172.24.73.79',
    port: 54322,
    database: 'postgres',
    user: 'postgres',
    password: 'postgres',
    ssl: false
  },
  {
    name: 'Supabase Port 54322 with SSL',
    host: '172.24.73.79',
    port: 54322,
    database: 'postgres',
    user: 'postgres',
    password: 'postgres',
    ssl: { rejectUnauthorized: false }
  },
  {
    name: 'Standard Supabase Local',
    host: '172.24.73.79',
    port: 54322,
    database: 'postgres',
    user: 'supabase_admin',
    password: 'postgres',
    ssl: { rejectUnauthorized: false }
  },
  {
    name: 'Supabase anon user',
    host: '172.24.73.79',
    port: 54322,
    database: 'postgres',
    user: 'anon',
    password: 'postgres',
    ssl: { rejectUnauthorized: false }
  }
];

async function testConnection(config) {
  console.log(`\n🔍 Testing: ${config.name}`);
  console.log(`   Host: ${config.host}:${config.port}`);
  console.log(`   User: ${config.user}`);
  console.log(`   SSL: ${config.ssl ? 'Yes' : 'No'}`);

  const pool = new Pool({
    user: config.user,
    password: config.password,
    host: config.host,
    port: config.port,
    database: config.database,
    ssl: config.ssl,
    connectionTimeoutMillis: 5000,
    query_timeout: 5000
  });

  try {
    const res = await pool.query('SELECT version() as version, NOW() as server_time, current_database() as database');
    console.log('✅ SUCCESS: Connected successfully!');
    console.log(`   PostgreSQL: ${res.rows[0].version.split(' ')[1]} ${res.rows[0].version.split(' ')[2]}`);
    console.log(`   Database: ${res.rows[0].database}`);
    console.log(`   Server Time: ${res.rows[0].server_time}`);

    // List available databases
    const dbList = await pool.query('SELECT datname FROM pg_database WHERE NOT datistemplate ORDER BY datname');
    console.log(`   Available Databases: ${dbList.rows.map(r => r.datname).join(', ')}`);

    return { success: true, config, info: res.rows[0] };
  } catch (error) {
    console.log(`❌ FAILED: ${error.message}`);
    return { success: false, config, error: error.message };
  } finally {
    await pool.end();
  }
}

async function main() {
  console.log('🔍 Supabase Connection Diagnostic');
  console.log('========================================');

  let workingConfig = null;
  const results = [];

  for (const config of configs) {
    const result = await testConnection(config);
    results.push(result);
    if (result.success && !workingConfig) {
      workingConfig = result.config;
    }
  }

  console.log('\n📊 DIAGNOSTIC SUMMARY');
  console.log('========================================');

  if (workingConfig) {
    console.log(`✅ Working Configuration Found: ${workingConfig.name}`);
    console.log('\n📝 Update your .env file with:');
    console.log(`DB_HOST=${workingConfig.host}`);
    console.log(`DB_PORT=${workingConfig.port}`);
    console.log(`DB_NAME=${workingConfig.database}`);
    console.log(`DB_USER=${workingConfig.user}`);
    console.log(`DB_PASSWORD=${workingConfig.password}`);

    console.log('\n📝 And update database.ts SSL configuration:');
    if (workingConfig.ssl) {
      console.log('ssl: { rejectUnauthorized: false }');
    } else {
      console.log('ssl: false');
    }
  } else {
    console.log('❌ No working configuration found');
    console.log('\n🔧 Troubleshooting Steps:');
    console.log('1. Verify Supabase is running: docker ps | grep supabase');
    console.log('2. Check Supabase configuration: supabase status');
    console.log('3. Try accessing Supabase Studio: http://172.24.73.79:3000');
    console.log('4. Verify network connectivity: ping 172.24.73.79');
    console.log('5. Check if PostgreSQL is running on different ports');
    console.log('6. Verify authentication method (password vs trust)');
  }

  // Export results for potential use
  require('fs').writeFileSync('/tmp/supabase-diagnostic-results.json', JSON.stringify(results, null, 2));
  console.log('\n💾 Detailed results saved to: /tmp/supabase-diagnostic-results.json');
}

// Load environment variables
require('dotenv').config();

main().catch(console.error);