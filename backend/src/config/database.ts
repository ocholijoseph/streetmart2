import { DataSource } from 'typeorm';
import { config } from './environment';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.username,
  password: config.database.password,
  database: config.database.name,
  synchronize: config.database.synchronize,
  logging: config.database.logging,
  entities: [__dirname + '/../models/**/*.ts'],
  migrations: [__dirname + '/../migrations/**/*.ts'],
  subscribers: [__dirname + '/../subscribers/**/*.ts'],
  ssl: config.database.ssl,
  extra: {
    max: config.database.maxConnections,
    idleTimeoutMillis: config.database.idleTimeout,
    connectionTimeoutMillis: config.database.connectionTimeout,
  },
});

// Initialize database connection
export const initializeDatabase = async (): Promise<void> => {
  try {
    await AppDataSource.initialize();
    console.log('Database connection established successfully');
  } catch (error) {
    console.error('Error during database initialization:', error);
    throw error;
  }
};

// Close database connection
export const closeDatabase = async (): Promise<void> => {
  try {
    await AppDataSource.destroy();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error during database closure:', error);
    throw error;
  }
};

// Run database migrations
export const runMigrations = async (): Promise<void> => {
  try {
    await AppDataSource.runMigrations();
    console.log('Database migrations completed successfully');
  } catch (error) {
    console.error('Error during database migrations:', error);
    throw error;
  }
};

// Revert database migrations
export const revertMigrations = async (): Promise<void> => {
  try {
    await AppDataSource.undoLastMigration();
    console.log('Last database migration reverted successfully');
  } catch (error) {
    console.error('Error during database migration reversion:', error);
    throw error;
  }
};