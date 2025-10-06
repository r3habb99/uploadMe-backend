import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { serverConfig } from '@/config';
import { connectDatabase } from '@/config/database';
import { logger } from '@/utils/logger';
import { errorHandler } from '@/middleware/error';

// Import routes (to be implemented)
// import restRoutes from '@/api/rest';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors(serverConfig.cors));

// Rate limiting
const limiter = rateLimit({
  windowMs: serverConfig.rateLimit.windowMs,
  max: serverConfig.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later.',
});
app.use(limiter);

// General middleware
app.use(compression());
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: serverConfig.nodeEnv,
  });
});

// API routes (to be implemented)
// app.use(`${serverConfig.apiPrefix}/${serverConfig.apiVersion}`, restRoutes);

// REST API routes will be mounted here
// app.use(`${serverConfig.apiPrefix}/${serverConfig.apiVersion}`, restRoutes);

// Error handling middleware (should be last)
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
  });
});

const startServer = async (): Promise<void> => {
  try {
    // Connect to database
    await connectDatabase();

    // Start server
    app.listen(serverConfig.port, serverConfig.host, () => {
      logger.info(`Server running on http://${serverConfig.host}:${serverConfig.port}`);
      logger.info(`Environment: ${serverConfig.nodeEnv}`);
      logger.info(`REST API: http://${serverConfig.host}:${serverConfig.port}${serverConfig.apiPrefix}/${serverConfig.apiVersion}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start the server
startServer();
