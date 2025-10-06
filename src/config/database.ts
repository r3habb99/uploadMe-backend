import mongoose from 'mongoose';
import { logger } from '@/utils/logger';
import { initializeDatabase } from '@/utils/database';

interface DatabaseConfig {
  uri: string;
  options: mongoose.ConnectOptions;
}

const getDatabaseConfig = (): DatabaseConfig => {
  const uri = process.env['NODE_ENV'] === 'test'
    ? process.env['MONGODB_TEST_URI'] || 'mongodb://localhost:27017/uploadme_test'
    : process.env['MONGODB_URI'] || 'mongodb://localhost:27017/uploadme';

  const options: mongoose.ConnectOptions = {
    // Connection options can be added here
  };

  return { uri, options };
};

export const connectDatabase = async (): Promise<void> => {
  try {
    const { uri, options } = getDatabaseConfig();

    await mongoose.connect(uri, options);

    logger.info('Database connected successfully');

    // Initialize database with admin users and other required data
    await initializeDatabase();
  } catch (error) {
    logger.error('Database connection failed:', error);
    process.exit(1);
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    logger.info('Database disconnected successfully');
  } catch (error) {
    logger.error('Database disconnection failed:', error);
  }
};

// Handle connection events
mongoose.connection.on('connected', () => {
  logger.info('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (error) => {
  logger.error('Mongoose connection error:', error);
});

mongoose.connection.on('disconnected', () => {
  logger.info('Mongoose disconnected from MongoDB');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await disconnectDatabase();
  process.exit(0);
});
