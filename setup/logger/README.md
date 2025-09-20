# eGenomeAI Logger Library - Running Examples

This directory contains comprehensive running examples for the `@egenomeai-libs/logger` library, demonstrating enterprise-grade logging patterns, error handling, and distributed tracing capabilities.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│                 │    │                 │    │                 │
│   Application   │───▶│   Logger Core   │───▶│   Transports    │
│   Code          │    │   (Structured   │    │   (Console +    │
│                 │    │    Logging)     │    │    Winston)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
          │                       │                       │
          │                       │                       │
          ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Correlation    │    │  Performance    │    │  Error Handling │
│  Tracking       │    │  Monitoring     │    │  & Retry Logic  │
│  (Request IDs)  │    │  (Metrics)      │    │  (Centralized)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

1. **Node.js 18+** - Required for running examples
2. **NPM** - For installing dependencies
3. **Optional: Winston** - For enhanced transport configurations

### 1. Install Dependencies

```bash
# From the setup directory
npm install
```

### 2. Run Complete Demo

```bash
# Run the comprehensive demo (recommended first run)
npm run demo

# Or run the full workflow step by step
npm run demo:full
```

## 📋 Available Examples

### 🔧 Example Scripts

| Script | Description | Command |
|--------|-------------|---------|
| **Basic Logging** | Fundamental logging operations and patterns | `npm run basic-logging` |
| **Transport Configurations** | Console and Winston transport setups | `npm run transport-configurations` |
| **Error Handling** | Comprehensive error handling and recovery | `npm run error-handling` |
| **Correlation Tracing** | Request correlation and distributed tracing | `npm run correlation-tracing` |
| **Performance Monitoring** | Metrics collection and performance tracking | `npm run performance-monitoring` |
| **Dependency Injection** | InversifyJS integration patterns | `npm run dependency-injection` |
| **Comprehensive Demo** | Complete end-to-end workflow | `npm run demo` |

### 📁 File Structure

```
setup/
├── package.json                           # Dependencies and scripts
├── examples/
│   ├── 01-basic-logging.js               # Basic logging operations
│   ├── 02-transport-configurations.js    # Transport setup patterns
│   ├── 03-error-handling.js              # Error handling examples
│   ├── 04-correlation-tracing.js         # Correlation tracking
│   ├── 05-performance-monitoring.js      # Performance metrics
│   ├── 06-dependency-injection.js        # DI patterns
│   └── 07-comprehensive-demo.js          # Complete demo workflow
└── README.md                             # This file
```

## 🎯 Example Details

### 1. Basic Logging (`01-basic-logging.js`)

**Purpose**: Demonstrate fundamental logging operations and patterns

**Features**:
- ✅ Logger creation and configuration
- ✅ All log levels (error, warn, info, http, verbose, debug, silly)
- ✅ Structured logging with metadata
- ✅ Service-specific logger creation
- ✅ Basic health monitoring

**Key Operations**:
- Logger factory usage
- Log level validation
- Metadata attachment
- Internal error tracking

**Run**:
```bash
npm run basic-logging
```

**Output**:
```
🚀 Starting Basic Logging Patterns
✅ Logger created successfully
📝 Demonstrating all log levels...
   • ERROR: System failure occurred
   • WARN: Database connection slow
   • INFO: User login successful
   • HTTP: GET /api/users 200
   • VERBOSE: Detailed operation info
   • DEBUG: Variable state check
   • SILLY: Ultra-detailed trace

📊 Logger Health:
   • Internal errors: 0
   • Total logs: 7
   • Performance: healthy
```

### 2. Transport Configurations (`02-transport-configurations.js`)

**Purpose**: Demonstrate console and Winston transport configurations

**Features**:
- ✅ Console transport with formatting
- ✅ Winston transport integration
- ✅ Multiple transport configurations
- ✅ Log level filtering per transport
- ✅ Format customization

**Transport Types**:
- Console transport (colorized, formatted)
- Winston file transport (JSON, structured)
- Winston daily rotate files
- Combined transport configurations

**Run**:
```bash
npm run transport-configurations
```

**Output**:
```
🚀 Transport Configuration Patterns
✅ Console transport configured
✅ Winston file transport configured
📝 Logging to multiple transports...

Console Output:
[INFO] 2024-01-15 10:30:45 User action performed

File Output (logs/app.log):
{"level":"info","message":"User action performed","timestamp":"2024-01-15T10:30:45.123Z","service":"transport-demo"}

📊 Transport Statistics:
   • Console logs: 5
   • File logs: 3
   • Total transports: 2
```

### 3. Error Handling (`03-error-handling.js`)

**Purpose**: Comprehensive error handling and recovery patterns

**Features**:
- ✅ Custom error classes
- ✅ Centralized error handler
- ✅ Retry logic implementation
- ✅ Error context preservation
- ✅ Graceful degradation
- ✅ Error reporting systems

**Error Types**:
- Database connection errors
- HTTP request errors
- Validation errors
- System errors
- Custom business logic errors

**Run**:
```bash
npm run error-handling
```

**Output**:
```
🚀 Error Handling Patterns
✅ Error handler initialized
💥 Simulating various error scenarios...

🔍 Database Error:
   • Type: DatabaseConnectionError
   • Message: Connection timeout
   • Retry attempts: 3
   • Final status: handled

🔍 HTTP Error:
   • Type: HttpRequestError
   • Status: 503
   • Message: Service unavailable
   • Retry logic: exponential backoff

📊 Error Statistics:
   • Total errors: 5
   • Handled successfully: 5
   • Retries performed: 8
```

### 4. Correlation Tracing (`04-correlation-tracing.js`)

**Purpose**: Request correlation and distributed tracing

**Features**:
- ✅ Automatic correlation ID generation
- ✅ Request tracking across services
- ✅ Performance timing
- ✅ Distributed trace context
- ✅ Request flow visualization

**Tracing Capabilities**:
- Request ID propagation
- Service call correlation
- Performance measurements
- Request flow tracking
- Context preservation

**Run**:
```bash
npm run correlation-tracing
```

**Output**:
```
🚀 Correlation Tracing Patterns
✅ Correlation system initialized

🔍 Request Flow Tracking:
   • Request ID: req_1705315845123
   • Service: user-service
   • Operation: user_login
   • Duration: 45ms

🔍 Distributed Trace:
   req_1705315845123 → [API Gateway] → [Auth Service] → [User Service] → [Database]
   
📊 Trace Statistics:
   • Total requests: 3
   • Average duration: 67ms
   • Services involved: 4
```

### 5. Performance Monitoring (`05-performance-monitoring.js`)

**Purpose**: Metrics collection and performance tracking

**Features**:
- ✅ Built-in performance metrics
- ✅ Custom metric collection
- ✅ Performance alerts
- ✅ Resource usage monitoring
- ✅ Statistics reporting

**Metrics Tracked**:
- Log throughput (logs/second)
- Average log processing time
- Memory usage
- Error rates
- Transport performance

**Run**:
```bash
npm run performance-monitoring
```

**Output**:
```
🚀 Performance Monitoring Patterns
✅ Performance monitoring enabled

📊 Real-time Metrics:
   • Logs per second: 1,234
   • Average latency: 2.3ms
   • Memory usage: 45.2MB
   • Error rate: 0.02%
   • Transport efficiency: 98.7%

⚡ Performance Alerts:
   • ✅ All metrics within normal range
   • ✅ No performance degradation detected
   • ✅ Memory usage stable
```

### 6. Dependency Injection (`06-dependency-injection.js`)

**Purpose**: InversifyJS integration and DI patterns

**Features**:
- ✅ Clean DI container setup
- ✅ Service injection patterns
- ✅ Logger factory injection
- ✅ Categorized type organization
- ✅ Production DI patterns

**DI Patterns**:
- Container configuration
- Service binding
- Constructor injection
- Factory pattern injection
- Decorator-based injection

**Run**:
```bash
npm run dependency-injection
```

**Output**:
```
🚀 Dependency Injection Patterns
✅ DI container configured
✅ Service bindings established

🔍 Service Integration:
   • UserService: Logger injected successfully
   • OrderService: Logger factory injected
   • PaymentService: Error handler injected

📊 DI Statistics:
   • Services registered: 3
   • Logger instances: 3
   • Container health: healthy
```

### 7. Comprehensive Demo (`07-comprehensive-demo.js`)

**Purpose**: Complete end-to-end workflow demonstration

**Workflow**:
1. 🔧 **Basic Setup** - Logger creation and configuration
2. 🚛 **Transport Demo** - Multiple transport configurations
3. 💥 **Error Handling** - Error scenarios and recovery
4. 🔍 **Correlation** - Request tracking demonstration
5. ⚡ **Performance** - Metrics and monitoring
6. 🏗️ **DI Integration** - Dependency injection patterns

**Run**:
```bash
npm run demo
```

**Output**:
```
🚀 eGenomeAI Logger Library - Comprehensive Demo
========================================

🎯 Key Features Demonstrated:
  • Simplified enterprise logging with structured output
  • Configurable log levels with automatic validation
  • Console and Winston transport integration
  • Request correlation and distributed tracing
  • Performance monitoring and health checks
  • Clean dependency injection patterns

🔧 STEP 1: Basic logging patterns...
✅ Step 1 completed successfully

🚛 STEP 2: Transport configurations...
✅ Step 2 completed successfully

💥 STEP 3: Error handling patterns...
✅ Step 3 completed successfully

🔍 STEP 4: Correlation tracing...
✅ Step 4 completed successfully

⚡ STEP 5: Performance monitoring...
✅ Step 5 completed successfully

🏗️ STEP 6: Dependency injection...
✅ Step 6 completed successfully

🎉 eGenomeAI Logger Library Demo Completed!
🏆 Overall Success Rate: 6/6 (100%)
```

## 🔍 Monitoring & Health Checks

### Logger Health Monitoring

Each logger example includes health checks and internal error tracking:

```javascript
// Check logger health
const internalErrors = logger.getInternalErrors();
console.log('Internal errors:', internalErrors.length);

// Get performance metrics
const metrics = logger.getMetrics();
console.log('Total logs:', metrics.totalLogs);
console.log('Error rate:', metrics.errorRate);
```

### Performance Tracking

```javascript
// Enable performance monitoring
const logger = createLogger({
  service: 'my-service',
  enablePerformanceMonitoring: true,
  transports: [/* ... */],
});

```

## 🛠️ Development & Customization

### Adding Custom Transports

1. **Create Transport**: Implement `ILogTransport` interface
2. **Register Transport**: Add to transport factory
3. **Configure**: Update transport configurations
4. **Test**: Add to example scripts

### Custom Error Classes

```javascript
import { LoggableError } from '@egenomeai-libs/logger';

class CustomBusinessError extends LoggableError {
  constructor(message, context = {}) {
    super(message, 'BUSINESS_ERROR', context);
    this.name = 'CustomBusinessError';
  }
}
```

### Performance Tuning

**Logger Optimization**:
```javascript
const logger = createLogger({
  service: 'high-performance-service',
  level: LogLevel.INFO,
  enablePerformanceMonitoring: true,
  transports: [
    {
      type: TransportType.CONSOLE,
      level: LogLevel.ERROR, // Only errors to console
      format: 'simple',
    },
    {
      type: TransportType.WINSTON,
      level: LogLevel.INFO, // All info+ to file
      winstonConfig: {
        filename: 'logs/app.log',
        format: 'json',
        // Optimized for performance
        maxSize: '100MB',
        maxFiles: 10,
      },
    },
  ],
});
```

## 🚨 Troubleshooting

### Common Issues

**1. Transport Configuration Errors**
```bash
# Check winston installation
npm list winston

# Verify configuration
node -e "console.log(require('@egenomeai-libs/logger'))"
```

**2. Performance Issues**
```javascript
// Check logger performance
const metrics = logger.getMetrics();
if (metrics.errorRate > 0.05) {
  console.warn('High error rate detected:', metrics.errorRate);
}
```

### Debug Mode

Enable debug logging:
```bash
# Run with debug output
DEBUG=* npm run basic-logging

# Or with specific debugging
LOG_LEVEL=debug npm run correlation-tracing
```

## 📚 Integration Examples

### Express.js Integration

```javascript
import express from 'express';
import { createLogger, LogLevel, TransportType } from '@egenomeai-libs/logger';

const app = express();
const logger = createLogger({
  service: 'web-api',
  level: LogLevel.INFO,
  enableCorrelation: true,
  transports: [
    {
      type: TransportType.CONSOLE,
      level: LogLevel.INFO,
      format: 'simple',
      colorize: true,
    },
  ],
});

// Request logging middleware
app.use((req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] || `req_${Date.now()}`;
  logger.setCorrelationId(correlationId);
  logger.info('Request started', { 
    method: req.method, 
    url: req.url,
    correlationId 
  });
  next();
});

app.get('/api/health', (req, res) => {
  const health = {
    healthy: logger.getInternalErrors().length === 0,
    metrics: logger.getMetrics(),
  };
  res.json(health);
});
```

### Dependency Injection

```javascript
import 'reflect-metadata';
import { container, LOGGER_TYPES, InjectLogger } from '@egenomeai-libs/logger';
import { injectable } from 'inversify';

@injectable()
class UserService {
  constructor(
    @InjectLogger('user-service') private logger: any
  ) {}
  
  async createUser(userData) {
    this.logger.info('Creating user', { email: userData.email });
    try {
      // Business logic...
      this.logger.info('User created successfully');
    } catch (error) {
      this.logger.error('User creation failed', { error: error.message });
      throw error;
    }
  }
}
```

## 🎯 Next Steps

1. **Explore Library Features**: Review the main library documentation
2. **Production Setup**: Configure appropriate log levels and transports
3. **Monitoring**: Integrate with your monitoring infrastructure
4. **Performance Testing**: Benchmark with your expected load
5. **Error Handling**: Implement comprehensive error recovery strategies

## 🤝 Contributing

Found an issue or have an improvement? Please check the main repository's contributing guidelines.

---

Made with ❤️ by the eGenome AI Team
