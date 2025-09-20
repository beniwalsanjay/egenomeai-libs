#!/usr/bin/env node

/**
 * @file Basic Logging Patterns
 * This script demonstrates fundamental logging operations using the eGenomeAI logger library.
 * Shows basic operations like log levels, structured logging, and service-specific loggers.
 */

import {
  createLogger,
  createServiceLogger,
  getDefaultLogger,
  LogLevel,
  TransportType,
} from '@egenomeai-libs/logger';

/**
 * Sleep helper function
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Display section header
 */
function displayHeader(title) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📝 ${title}`);
  console.log(`${'='.repeat(60)}`);
}

/**
 * Basic Logger Creation and Configuration
 */
async function basicLoggerCreation() {
  displayHeader('Basic Logger Creation & Configuration');
  
  try {
    // Create basic logger with minimal configuration
    const basicLogger = createLogger({
      level: LogLevel.DEBUG,
      service: 'basic-demo',
      environment: 'development',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.DEBUG,
          format: 'simple',
          colorize: true,
        },
      ],
    });

    console.log('✅ Basic logger created successfully');

    // Test all log levels
    console.log('\n🔸 Demonstrating All Log Levels:');
    
    basicLogger.error('System failure occurred', { 
      errorCode: 'SYS_001', 
      component: 'database',
      severity: 'critical' 
    });
    
    basicLogger.warn('Database connection slow', { 
      responseTime: 5000, 
      threshold: 2000,
      component: 'database' 
    });
    
    basicLogger.info('User login successful', { 
      userId: 'user123', 
      sessionId: 'sess_abc123',
      loginMethod: 'oauth' 
    });
    
    basicLogger.http('GET /api/users', { 
      method: 'GET', 
      url: '/api/users', 
      statusCode: 200,
      responseTime: 125 
    });
    
    basicLogger.verbose('Detailed operation info', { 
      operation: 'userValidation', 
      steps: ['parseToken', 'validateSignature', 'checkExpiry'],
      duration: 45 
    });
    
    basicLogger.debug('Variable state check', { 
      variable: 'userProfile', 
      value: { id: 123, name: 'John' },
      checkpoint: 'afterValidation' 
    });
    
    basicLogger.silly('Ultra-detailed trace', { 
      trace: 'function_entry',
      function: 'processUserData',
      args: ['userId=123', 'includeProfile=true'],
      memory: '45.2MB' 
    });

    // Check logger health
    const internalErrors = basicLogger.getInternalErrors();
    
    console.log('\n📊 Logger Health Check:');
    console.log(`   • Internal errors: ${internalErrors.length}`);
    console.log(`   • Logger status: ${internalErrors.length === 0 ? 'healthy' : 'needs attention'}`);

    if (internalErrors.length > 0) {
      console.log('   ⚠️ Internal errors detected:');
      internalErrors.forEach((error, index) => {
        console.log(`     ${index + 1}. ${error.message}`);
      });
    }

    console.log('\n✅ Basic logging operations completed successfully');

  } catch (error) {
    console.error('\n❌ Basic logging operations failed:', error.message);
    throw error;
  }
}

/**
 * Service-Specific Logger Examples
 */
async function serviceSpecificLoggers() {
  displayHeader('Service-Specific Logger Patterns');
  
  try {
    // Create service-specific loggers
    console.log('✅ Creating service-specific loggers...');

    const userServiceLogger = createServiceLogger('user-service', {
      level: LogLevel.INFO,
      environment: 'production',
    });

    const paymentServiceLogger = createServiceLogger('payment-service', {
      level: LogLevel.WARN,
      environment: 'production',
    });

    const orderServiceLogger = createServiceLogger('order-service', {
      level: LogLevel.DEBUG,
      environment: 'development',
    });

    console.log('✅ Service loggers created successfully');

    // Demonstrate service-specific logging
    console.log('\n🔸 Service-Specific Logging:');
    
    // User service operations
    userServiceLogger.info('User registration started', { 
      email: 'user@example.com',
      registrationMethod: 'email',
      referrer: 'organic' 
    });
    
    userServiceLogger.info('User validation completed', { 
      userId: 'user_001',
      validationSteps: ['email', 'phone', 'identity'],
      duration: 250 
    });

    // Payment service operations (higher log level - only warnings+)
    paymentServiceLogger.warn('Payment gateway response slow', { 
      gateway: 'stripe',
      responseTime: 3500,
      orderId: 'order_123' 
    });
    
    paymentServiceLogger.error('Payment processing failed', { 
      orderId: 'order_123',
      paymentMethod: 'credit_card',
      errorCode: 'DECLINED',
      amount: 99.99 
    });

    // Order service operations (debug level - all logs)
    orderServiceLogger.debug('Order validation starting', { 
      orderId: 'order_456',
      items: 3,
      totalAmount: 157.50 
    });
    
    orderServiceLogger.info('Order processing completed', { 
      orderId: 'order_456',
      status: 'confirmed',
      processingTime: 1200 
    });

    // Get default logger
    console.log('\n🔸 Default Logger Usage:');
    const defaultLogger = getDefaultLogger();
    defaultLogger.info('Using default logger instance', { 
      component: 'app-startup',
      version: '1.0.0' 
    });

    console.log('\n✅ Service-specific logging completed successfully');

  } catch (error) {
    console.error('\n❌ Service-specific logging failed:', error.message);
    throw error;
  }
}

/**
 * Structured Logging and Metadata Examples
 */
async function structuredLoggingExamples() {
  displayHeader('Structured Logging & Metadata');
  
  try {
    const logger = createLogger({
      level: LogLevel.INFO,
      service: 'structured-demo',
      environment: 'development',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.INFO,
          format: 'simple',
          colorize: true,
        },
      ],
    });

    console.log('✅ Structured logging logger created');

    // Demonstrate structured logging patterns
    console.log('\n🔸 Structured Logging Patterns:');

    // 1. Request/Response logging
    logger.info('HTTP Request', {
      request: {
        method: 'POST',
        url: '/api/users',
        headers: {
          'content-type': 'application/json',
          'user-agent': 'eGenomeApp/1.0.0',
        },
        body: { email: 'user@example.com', name: 'John Doe' },
      },
      client: {
        ip: '192.168.1.100',
        userAgent: 'eGenomeApp/1.0.0',
      },
    });

    // 2. Business event logging
    logger.info('Business Event', {
      event: 'user_subscription_created',
      user: {
        id: 'user_789',
        email: 'user@example.com',
        plan: 'premium',
      },
      subscription: {
        id: 'sub_abc123',
        plan: 'premium',
        billingCycle: 'monthly',
        amount: 29.99,
        currency: 'USD',
      },
      metadata: {
        source: 'web_app',
        campaign: 'spring_promotion',
        referrer: 'google_ads',
      },
    });

    // 3. Performance metrics logging
    logger.info('Performance Metrics', {
      operation: 'database_query',
      query: 'SELECT * FROM users WHERE active = true',
      performance: {
        executionTime: 45,
        rowsReturned: 1250,
        indexesUsed: ['idx_users_active', 'idx_users_created_at'],
      },
      database: {
        host: 'db-primary.example.com',
        pool: {
          active: 8,
          idle: 2,
          total: 10,
        },
      },
    });

    // 4. Error context logging
    logger.error('Operation Failed', {
      error: {
        name: 'ValidationError',
        message: 'Email format is invalid',
        code: 'INVALID_EMAIL',
        field: 'email',
        value: 'invalid-email-format',
      },
      context: {
        operation: 'user_registration',
        step: 'email_validation',
        userId: null,
        sessionId: 'sess_xyz789',
      },
      request: {
        id: 'req_12345',
        ip: '192.168.1.100',
        userAgent: 'Mozilla/5.0...',
      },
    });

    console.log('\n✅ Structured logging examples completed successfully');

  } catch (error) {
    console.error('\n❌ Structured logging examples failed:', error.message);
    throw error;
  }
}

/**
 * Logger Configuration Examples
 */
async function loggerConfigurationExamples() {
  displayHeader('Logger Configuration Examples');
  
  try {
    console.log('✅ Demonstrating various logger configurations...');

    // 1. Development logger
    console.log('\n🔸 Development Logger Configuration:');
    const devLogger = createLogger({
      level: LogLevel.DEBUG,
      service: 'dev-app',
      environment: 'development',
      enableCorrelation: true,
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.DEBUG,
          format: 'simple',
          colorize: true,
        },
      ],
    });

    devLogger.debug('Development logger active', { 
      config: 'development',
      features: ['performance', 'correlation', 'debug'] 
    });

    // 2. Production logger
    console.log('\n🔸 Production Logger Configuration:');
    const prodLogger = createLogger({
      level: LogLevel.INFO,
      service: 'prod-app',
      environment: 'production',
      enableCorrelation: true,
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.ERROR, // Only errors to console in production
          format: 'json',
          colorize: false,
        },
      ],
    });

    prodLogger.info('Production logger active', { 
      config: 'production',
      transports: ['console'],
      level: 'info' 
    });

    // 3. High-performance logger
    console.log('\n🔸 High-Performance Logger Configuration:');
    const perfLogger = createLogger({
      level: LogLevel.WARN, // Minimal logging for performance
      service: 'high-perf-app',
      environment: 'production',
      enableCorrelation: false,
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.ERROR,
          format: 'simple',
          colorize: false,
        },
      ],
    });

    perfLogger.warn('High-performance logger active', { 
      optimizations: ['minimal_logging', 'no_performance_monitoring', 'no_correlation'] 
    });

    console.log('\n✅ Logger configuration examples completed successfully');

  } catch (error) {
    console.error('\n❌ Logger configuration examples failed:', error.message);
    throw error;
  }
}

/**
 * Main function to run all basic logging examples
 */
async function runBasicLogging() {
  console.log('🚀 eGenomeAI Logger Library - Basic Logging Examples\n');
  console.log('This demo shows fundamental logging operations, service-specific loggers, and structured logging patterns.');
  
  try {
    await basicLoggerCreation();
    await serviceSpecificLoggers();
    await structuredLoggingExamples();
    await loggerConfigurationExamples();
    
    console.log('\n🎉 All basic logging patterns completed successfully!');
    console.log('\n🚀 Next steps:');
    console.log('  • Try transport configurations: npm run transport-configurations');
    console.log('  • Explore error handling: npm run error-handling');
    console.log('  • Run full demo: npm run demo');

  } catch (error) {
    console.error('\n💥 Basic logging demo failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runBasicLogging();
}

export {
  runBasicLogging,
  basicLoggerCreation,
  serviceSpecificLoggers,
  structuredLoggingExamples,
  loggerConfigurationExamples,
};
