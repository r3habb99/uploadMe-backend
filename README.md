# UploadMe Backend

A comprehensive Node.js backend application with TypeScript, Express.js, MongoDB, and REST API architecture for file upload and management operations.

## 🏗️ Architecture Overview

This application follows a **REST API architecture**:

- **REST APIs**: Handle file upload/download operations and all business logic operations (metadata, user management)

## 📁 Folder Structure

```text
backend/
├── src/                          # Source code
│   ├── api/                      # API layer (entry points)
│   │   └── rest/                 # REST API routes (all operations)
│   ├── config/                   # Configuration files
│   │   ├── database.ts           # Database connection config
│   │   ├── server.ts             # Server configuration
│   │   ├── auth.ts               # Authentication config
│   │   └── index.ts              # Config exports
│   ├── controllers/              # Request handlers
│   │   └── rest/                 # REST controllers (all operations)
│   ├── middleware/               # Express middleware
│   │   ├── auth/                 # Authentication middleware
│   │   ├── validation/           # Request validation
│   │   ├── upload/               # File upload handling
│   │   ├── error/                # Error handling
│   │   └── index.ts              # Middleware exports
│   ├── models/                   # Database models
│   │   ├── user/                 # User model
│   │   ├── file/                 # File model
│   │   └── index.ts              # Model exports
│   ├── services/                 # Business logic layer
│   │   ├── auth/                 # Authentication services
│   │   ├── file/                 # File management services
│   │   ├── user/                 # User management services
│   │   └── index.ts              # Service exports
│   ├── schemas/                  # Schema definitions
│   │   ├── validation/           # Joi validation schemas
│   │   └── index.ts              # Schema exports
│   ├── types/                    # TypeScript type definitions
│   │   ├── common/               # Common types
│   │   ├── api/                  # API-specific types
│   │   ├── database/             # Database model types
│   │   └── index.ts              # Type exports
│   ├── utils/                    # Utility functions
│   │   ├── database/             # Database utilities
│   │   ├── file/                 # File handling utilities
│   │   ├── logger/               # Logging utilities
│   │   ├── validation/           # Validation utilities
│   │   └── index.ts              # Utility exports

│   ├── routes/                   # Route aggregators
│   └── server.ts                 # Application entry point
├── config/                       # External configuration

├── docs/                         # Documentation
├── logs/                         # Application logs
├── uploads/                      # File upload directory
├── dist/                         # Compiled JavaScript (generated)
├── node_modules/                 # Dependencies (generated)
├── package.json                  # Project dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── jest.config.js                # Jest testing configuration
├── .eslintrc.js                  # ESLint configuration
├── .prettierrc                   # Prettier configuration
├── .env.example                  # Environment variables template
├── .gitignore                    # Git ignore rules
└── README.md                     # This file
```

## 🔧 Technology Stack

- **Runtime**: Node.js (>= 18.0.0)
- **Language**: TypeScript 5.6+
- **Framework**: Express.js 4.19+
- **Database**: MongoDB with Mongoose ODM 8.7+
- **APIs**: REST (all operations)
- **Authentication**: JWT with bcrypt
- **File Upload**: Multer v2
- **Validation**: Joi + express-validator
- **Code Quality**: ESLint v9 + Prettier
- **Logging**: Winston

## 🚀 Getting Started

### Prerequisites

- Node.js (>= 18.0.0)
- MongoDB (>= 4.4)
- npm (>= 8.0.0)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start MongoDB**

   ```bash
   # Make sure MongoDB is running on your system
   mongod
   ```

5. **Run the application**

   ```bash
   # Development mode
   npm run dev
   
   # Production build
   npm run build
   npm start
   ```

## 📝 Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server

- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run format` - Format code with Prettier
- `npm run typecheck` - Run TypeScript type checking

## 🔗 API Endpoints

### REST API (File Operations)

- `POST /api/v1/files/upload` - Upload single file
- `POST /api/v1/files/upload/multiple` - Upload multiple files
- `GET /api/v1/files/:id/download` - Download file
- `GET /api/v1/files/:id` - Get file metadata
- `DELETE /api/v1/files/:id` - Delete file

### REST API (Business Logic)

- User management endpoints: `/api/v1/users/*`
- Authentication endpoints: `/api/v1/auth/*`
- File metadata endpoints: `/api/v1/files/*` (metadata operations)

## 🏛️ Architecture Principles

### Separation of Concerns

- **Controllers**: Handle HTTP requests/responses
- **Services**: Contain business logic
- **Models**: Define data structure and database operations
- **Middleware**: Handle cross-cutting concerns
- **Utils**: Provide reusable utility functions

### API Design Philosophy

- **REST for All Operations**: Consistent RESTful endpoints for file operations, user management, and business logic
- **Clear Resource-based URLs**: Intuitive endpoint structure following REST conventions

### Code Organization

- **Feature-based structure**: Related functionality grouped together
- **Clear boundaries**: Organized REST API logic with proper separation of concerns
- **Shared components**: Common utilities, middleware, and types
- **Type safety**: Comprehensive TypeScript definitions

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Request validation and sanitization
- File type and size restrictions
- Rate limiting
- CORS configuration
- Security headers with Helmet

## 📊 Monitoring & Logging

- Structured logging with Winston
- Request/response logging
- Error tracking and reporting
- Performance monitoring capabilities

## 🚀 Deployment

The application is containerization-ready and can be deployed to:

- Docker containers
- Cloud platforms (AWS, GCP, Azure)
- Traditional VPS/dedicated servers

## 📚 Next Steps

After setting up the folder structure, implement features incrementally:

1. **Authentication System** (REST)
2. **User Management** (REST)
3. **File Upload API** (REST)
4. **File Download API** (REST)
5. **File Metadata Management** (REST)
6. **Documentation**
7. **Deployment Configuration**

## 🤝 Contributing

1. Follow the established folder structure
2. Follow REST API best practices and conventions
3. Follow TypeScript best practices
4. Use the provided linting and formatting tools

## 📄 License

ISC License - see package.json for details
