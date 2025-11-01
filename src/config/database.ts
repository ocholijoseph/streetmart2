import { Pool } from 'pg';
import { config } from './environment';

// Connection pool configuration
export const dbConfig = {
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  host: config.DB_HOST,
  port: config.DB_PORT,
  database: config.DB_NAME,
  ssl: false, // Local Supabase works without SSL
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// Create a new pool instance
const pool = new Pool(dbConfig);

// Error handling
pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
  // Don't exit in development, just log the error
  if (config.NODE_ENV === 'production') {
    process.exit(-1);
  }
});

export default pool;