# @egenomeai-libs/logger

A simplified enterprise-level logging library for eGenome applications with structured logging, configurable transports, distributed tracing, and comprehensive error handling.

## Features

### Core Logging
- **Structured Logging**: JSON-based structured logs with metadata support and type safety
- **Multiple Log Levels**: Error, warn, info, http, verbose, debug, silly with automatic validation
- **Configurable Transports**: Console and Winston integration with fallback mechanisms
- **High Performance**: Optimized for minimal overhead with efficient async operations
- **Request Correlation**: Automatic correlation ID tracking across requests
- **Internal Error Tracking**: Built-in error debugging and diagnostic capabilities
- **Dependency Injection**: Full Inversify integration with consistent patterns

### Enterprise Features
- **Distributed Tracing**: Correlation ID support for cross-service observability
- **Error Handling System**: Comprehensive error classes with built-in logging, retry logic, and context management
- **Centralized Error Management**: Global error handling, reporting, and Express middleware integration
- **Environment Configuration**: Smart environment variable handling with automatic type validation
- **Debug & Diagnostics**: Internal error tracking and diagnostic tools

### Simplified Architecture
- **No Plugin System**: Removed complexity while maintaining essential features
- **Two Transport Types**: Console and configurable Winston for maximum flexibility
- **Consistent DI Patterns**: Follows the same inversify patterns as cache and payment services
- **Backward Compatibility**: No backward compatibility required - fresh, clean implementation

## Installation

```bash
npm install @egenomeai-libs/logger
```

### Optional Dependencies
```bash
# For Winston integration (recommended for production)
npm install winston
```

## Quick Start

### Basic Usage

```typescript
import { createLogger, LogLevel, TransportType } from '@egenomeai-libs/logger';

const logger = createLogger({
  level: LogLevel.INFO,
  service: 'my-service',
  environment: 'production',
  transports: [
    {
      type: TransportType.CONSOLE,
      level: LogLevel.DEBUG,
      colorize: true,
    },
    {
      type: TransportType.WINSTON,
      level: LogLevel.INFO,
      options: {
        transports: [
          {
            type: 'file',
            filename: 'logs/application.log',
            maxSize: '10MB',
            maxFiles: 5,
          },
        ],
      },
    },
  ],
});

// Basic logging
logger.info('Application started', { port: 3000, version: '1.0.0' });
logger.error('Database connection failed', { error: 'Connection timeout' });
logger.warn('High memory usage detected', { usage: '85%' });
```

### Development Setup

```typescript
import { setupDevelopmentLogging } from '@egenomeai-libs/logger';

const logger = setupDevelopmentLogging('my-service');
logger.debug('Development message'); // Colorized console output
```

### Production Setup

```typescript
import { setupProductionLogging } from '@egenomeai-libs/logger';

const logger = setupProductionLogging('my-service');
// Includes console for errors and winston file transport for all logs
```

## Dependency Injection

The logger library follows consistent Inversify patterns matching the cache and payment services.

### Clean DI Setup

```typescript
import 'reflect-metadata';
import { 
  container,
  LOGGER_TYPES,
  SERVICE_TYPES,
  TRANSPORT_TYPES,
  InjectLogger, 
  InjectLoggerFactory,
  type ILogger,
  type ILoggerFactory 
} from '@egenomeai-libs/logger';
import { injectable } from 'inversify';

// Use the pre-configured container with ContainerModule pattern
const factory = container.get<ILoggerFactory>(LOGGER_TYPES.ILoggerFactory);
```

### Service Implementation

```typescript
@injectable()
class UserService {
  constructor(
    @InjectLoggerFactory() private readonly loggerFactory: ILoggerFactory
  ) {}
  
  async createUser(userData: { name: string; email: string }): Promise<void> {
    const logger = this.loggerFactory.createServiceLogger('user-service');
    
    logger.info('Creating new user', { 
      operation: 'createUser',
      email: userData.email 
    });
    
    try {
      // Business logic here
      logger.info('User created successfully', { 
        userId: 'user_123',
        email: userData.email 
      });
    } catch (error) {
      logger.error('Failed to create user', { 
        error: error instanceof Error ? error.message : String(error),
        email: userData.email 
      });
      throw error;
    }
  }
}
```

### Container Integration

```typescript
import { Container } from 'inversify';
import { loggerBindings, transportBindings, serviceBindings } from '@egenomeai-libs/logger';

// Create application container following consistent pattern
const appContainer = new Container({ defaultScope: 'Singleton' });

// Load logger modules using ContainerModule pattern
appContainer.load(loggerBindings, transportBindings, serviceBindings);

// Bind your services
appContainer.bind<UserService>('UserService').to(UserService);

// Use the services
const userService = appContainer.get<UserService>('UserService');
```

## Core Features

### Correlation Tracking
```typescript
// Set correlation ID for request tracking
logger.setCorrelationId('req_123456789');

// All subsequent logs will include the correlation ID
logger.info('Processing payment', { amount: 100, currency: 'USD' });
logger.error('Payment failed', { reason: 'Insufficient funds' });

// Clear correlation ID
logger.clearCorrelationId();
```

### Child Loggers
```typescript
// Create a child logger with additional context
const requestLogger = logger.child({
  requestId: 'req_123',
  userId: 'user_456',
  sessionId: 'sess_789',
});

// Child logger inherits parent configuration and adds context
requestLogger.info('User action', { action: 'purchase', productId: 'prod_123' });
```

### Debugging and Diagnostics
```typescript
// Get internal errors for debugging
const internalErrors = logger.getInternalErrors();
if (internalErrors.length > 0) {
  console.log('Logger internal errors:', internalErrors);
}

// Clear internal error history
logger.clearInternalErrors();
```


## Transports

### Console Transport
```typescript
{
  type: TransportType.CONSOLE,
  level: LogLevel.DEBUG,
  colorize: true, // Enable colors for development
}
```

### Winston Transport
```typescript
{
  type: TransportType.WINSTON,
  level: LogLevel.INFO,
  options: {
    // Any winston configuration
    transports: [
      {
        type: 'file',
        filename: 'logs/app.log',
        maxSize: '50MB',
        maxFiles: 10,
      },
      {
        type: 'daily-rotate-file',
        filename: 'logs/app-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        maxFiles: '14d',
      },
    ],
    format: 'json',
  },
}
```

## Error Handling System

### Simple, Flexible Error Creation

The simplified error system provides easy-to-use helper functions for common error types with automatic HTTP status mapping:

```typescript
import { 
  createError,
  createValidationError,
  createAuthenticationError,
  createAuthorizationError,
  createNotFoundError,
  createConflictError,
  createBusinessError,
  createSystemError,
  ErrorType,
  ErrorSeverity,
} from '@egenomeai-libs/logger';

// Simple validation error
const validationError = createValidationError('Email is required', {
  field: 'email',
  operation: 'user_registration',
});

// Authentication error with context
const authError = createAuthenticationError('Invalid JWT token', {
  tokenType: 'JWT',
  operation: 'api_access',
  userId: 'user_123',
});

// Business logic error with flexible context
const businessError = createBusinessError('Insufficient balance', {
  userId: 'user_456',
  accountId: 'acc_789',
  requiredAmount: 100.50,
  availableBalance: 25.75,
  operation: 'make_payment',
});

// System error with detailed context
const systemError = createSystemError('Database connection failed', {
  database: 'users_db',
  host: 'localhost',
  port: 5432,
  operation: 'user_lookup',
});
```

### Generic Error Creation

For custom error types, use the generic `createError` function:

```typescript
// Custom error with any context
const customError = createError({
  message: 'Custom business rule violation',
  type: ErrorType.BUSINESS,
  severity: ErrorSeverity.HIGH,
  code: 'CUSTOM_RULE_VIOLATION',
  context: {
    // Any domain-specific context
    orderId: 'ORDER123',
    customerId: 'CUST456',
    ruleViolated: 'max_daily_purchases',
    currentValue: 15,
    maxAllowed: 10,
    // E-commerce specific data
    productCategories: ['electronics', 'books'],
    paymentMethod: 'credit_card',
    shippingAddress: {
      country: 'US',
      state: 'CA',
    },
  },
  autoLog: true, // Control auto-logging
});
```

### Flexible Context System

The error context is completely flexible - add any properties needed for your domain:

```typescript
// E-commerce error context
const ecommerceError = createError({
  message: 'Payment processing failed',
  type: ErrorType.BUSINESS,
  context: {
    orderId: 'ORDER123',
    paymentId: 'PAY456',
    amount: 99.99,
    currency: 'USD',
    merchantId: 'MERCHANT789',
    gateway: 'stripe',
    customerEmail: 'user@example.com',
    billingAddress: { /* billing details */ },
    items: [
      { sku: 'ITEM001', quantity: 2, price: 29.99 },
      { sku: 'ITEM002', quantity: 1, price: 39.99 },
    ],
  },
});

// API error context
const apiError = createError({
  message: 'Rate limit exceeded',
  type: ErrorType.RATE_LIMIT,
  context: {
    endpoint: '/api/users',
    method: 'POST',
    clientId: 'CLIENT123',
    currentRequests: 150,
    maxRequests: 100,
    windowMinutes: 60,
    resetTime: new Date('2024-01-15T10:30:00Z'),
  },
});
```

### Error Handler Integration

```typescript
import { createErrorHandler } from '@egenomeai-libs/logger';

// Create error handler
const errorHandler = createErrorHandler(logger);

// Handle errors with context
const authError = createAuthenticationError('Invalid credentials', {
  operation: 'login',
  userId: 'user_123'
});
await errorHandler.handle(authError);

const validationError = createValidationError('Invalid email format', {
  field: 'email',
  operation: 'user_registration'
});
await errorHandler.handle(validationError);

// Express middleware integration
app.use(errorHandler.createExpressMiddleware());
```

### Error Context Extension

Easily extend error context as errors propagate through your system:

```typescript
// Base error
const baseError = createError({
  message: 'Operation failed',
  context: { operation: 'user_creation' },
});

// Add more context as error propagates
const enrichedError = baseError.withContext({
  requestId: 'req_123',
  sessionId: 'sess_456',
  ipAddress: '192.168.1.100',
  userAgent: 'Mozilla/5.0...',
});

// Add even more context in another layer
const fullyEnrichedError = enrichedError.withContext({
  microservice: 'user-service',
  version: '1.2.3',
  deployment: 'production',
  region: 'us-east-1',
});
```

## Configuration

### Logger Configuration

```typescript
interface LoggerConfig {
  /** Global log level */
  level?: LogLevel;
  /** Service name */
  service?: string;
  /** Service version */
  version?: string;
  /** Environment */
  environment?: string;
  /** Default metadata to include in all logs */
  defaultMetadata?: LogMetadata;
  /** Transport configurations */
  transports?: TransportConfig[];
  /** Enable request correlation */
  enableCorrelation?: boolean;
  /** Silent mode (disable all logging) */
  silent?: boolean;
  /** Exit on error */
  exitOnError?: boolean;
}
```

### Transport Configuration

```typescript
interface TransportConfig {
  /** Transport type */
  type: TransportType;
  /** Log level for this transport */
  level?: LogLevel;
  /** Enable colorization (console only) */
  colorize?: boolean;
  /** Winston configuration options */
  options?: Record<string, unknown>;
}
```

## Express Integration

```typescript
import express from 'express';
import { createErrorHandler, createValidationError, createSystemError } from '@egenomeai-libs/logger';

const app = express();
const logger = createLogger({ service: 'web-api' });

// Error handling with standardized logging
const errorHandler = createErrorHandler(logger);

// Use the error middleware
app.use(errorHandler.createExpressMiddleware());

// Example route that creates typed errors
app.post('/api/users', (req, res, next) => {
  if (!req.body.email) {
    return next(createValidationError('Email is required', {
      field: 'email',
      operation: 'user_creation',
      requestId: req.headers['x-request-id'],
    }));
  }
  
  try {
    // Create user logic here
    res.json({ success: true });
  } catch (error) {
    next(createSystemError('User creation failed', {
      operation: 'user_creation',
      requestId: req.headers['x-request-id'],
    }));
  }
});
```

## Performance Considerations

### Optimized Logging
The logger is designed for high performance with minimal overhead:

```typescript
// Logs are processed asynchronously and efficiently
logger.info('High-frequency operation', { iteration: i });

// Clean shutdown with resource cleanup
await logger.close();
```

### Memory Management
- Automatic log rotation (when using Winston with file transports)
- Configurable retention policies
- Bounded internal error history (max 50 entries)
- Efficient metadata handling with minimal object creation

## Testing

### Mock Logger for Testing
```typescript
import { createLogger } from '@egenomeai-libs/logger';

const testLogger = createLogger({
  silent: true, // Disable output during tests
  transports: [],
});

// Clean testing with internal error tracking
beforeEach(() => {
  testLogger.clearInternalErrors();
});

afterEach(() => {
  const errors = testLogger.getInternalErrors();
  if (errors.length > 0) {
    console.warn('Logger errors in test:', errors);
  }
});
```

## Environment Variables

The logger automatically validates environment variables:

```typescript
// Automatic validation with fallback
const logger = createLogger({
  level: process.env.LOG_LEVEL as LogLevel, // Validates as LogLevel enum
  service: process.env.SERVICE_NAME || 'unknown-service',
  environment: process.env.NODE_ENV || 'development',
});
```

## Migration Guide

### From Plugin-Based Version
The logger has been simplified by removing the plugin system. Key changes:

- **Removed**: Plugin system, file transports, HTTP transports
- **Simplified**: Only Console and Winston transports
- **Maintained**: All core logging features, error handling, correlation tracking
- **Improved**: Consistent DI patterns, optimized performance

```typescript
// Before (with plugins)
const logger = createLogger({
  plugins: [
    { type: 'monitoring', name: 'newrelic', config: {...} }
  ]
});

// After (simplified)
const logger = createLogger({
  transports: [
    { type: TransportType.WINSTON, options: { /* winston config */ } }
  ]
});
```

### From Winston
```typescript
// Before (Winston)
const winston = require('winston');
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.Console(),
  ],
});

// After (@egenomeai-libs/logger)
const logger = createLogger({
  level: LogLevel.INFO,
  transports: [
    { 
      type: TransportType.WINSTON, 
      options: {
        transports: [
          { type: 'file', filename: 'error.log', level: 'error' }
        ]
      }
    },
    { type: TransportType.CONSOLE },
  ],
});
```

## TypeScript Support

Enhanced TypeScript support with automatic type validation:

```typescript
import { createLogger, LogLevel } from '@egenomeai-libs/logger';

// Automatic LogLevel validation from environment variables
const logger = createLogger({
  level: process.env.LOG_LEVEL as LogLevel, // Type-safe
  service: 'my-service',
});

// Type-safe diagnostic information
const internalErrors = logger.getInternalErrors();
console.log('Internal errors:', internalErrors);
```

## Contributing

See the main [CONTRIBUTING.md](../../CONTRIBUTING.md) for contribution guidelines.

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

- Documentation: [docs/](./docs/)
- Issues: [GitHub Issues](https://github.com/egenome/egenomeai-libs/issues)
- Discussions: [GitHub Discussions](https://github.com/egenome/egenomeai-libs/discussions)