import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const serverConfig = {
  // Server settings
  port: parseInt(process.env['PORT'] || '3000', 10),
  host: process.env['HOST'] || 'localhost',
  nodeEnv: process.env['NODE_ENV'] || 'development',

  // API settings
  apiVersion: process.env['API_VERSION'] || 'v1',
  apiPrefix: process.env['API_PREFIX'] || '/api',

  // CORS settings
  cors: {
    origin: process.env['CORS_ORIGIN']?.split(',') || ['http://localhost:3000'],
    credentials: process.env['CORS_CREDENTIALS'] === 'true',
  },

  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env['RATE_LIMIT_MAX_REQUESTS'] || '100', 10),
  },

  // File upload settings
  upload: {
    maxFileSize: parseInt(process.env['MAX_FILE_SIZE'] || '10485760', 10), // 10MB
    allowedTypes: process.env['ALLOWED_FILE_TYPES']?.split(',') || [
      'image/jpeg',
      'image/png',
      'image/gif',
      'application/pdf',
      'text/plain'
    ],
    uploadPath: process.env['UPLOAD_PATH'] || './uploads',
    maxFilesPerRequest: parseInt(process.env['MAX_FILES_PER_REQUEST'] || '5', 10),
  },


  // Development tools
  swagger: {
    enabled: process.env['ENABLE_SWAGGER'] === 'true',
    path: process.env['SWAGGER_PATH'] || '/api-docs',
  },

  // Security settings
  security: {
    bcryptSaltRounds: parseInt(process.env['BCRYPT_SALT_ROUNDS'] || '12', 10),
    sessionSecret: process.env['SESSION_SECRET'] || 'default-session-secret',
  },
};

export const isDevelopment = serverConfig.nodeEnv === 'development';
export const isProduction = serverConfig.nodeEnv === 'production';
export const isTest = serverConfig.nodeEnv === 'test';
