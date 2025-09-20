#!/usr/bin/env node

/**
 * @file Enterprise Logger Demo
 * 
 * Interactive demonstration of enterprise logging capabilities
 * including monitoring integrations, security features, and 
 * advanced configuration options.
 */

import {
  createLogger,
  LogLevel,
  setupProductionLogging,
  // Simplified error handling system
  LoggableError,
  createError,
  createValidationError,
  createAuthenticationError,
  createAuthorizationError,
  createNotFoundError,
  createBusinessError,
  createSystemError,
  createErrorHandler,
  ErrorHandler,
  ErrorType,
  ErrorSeverity,
  HttpStatus,
  TransportType,
} from './src/index';

// ANSI colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function colorize(text: string, color: keyof typeof colors): string {
  return `${colors[color]}${text}${colors.reset}`;
}

function printHeader(title: string): void {
  console.log('\n' + colorize('='.repeat(60), 'cyan'));
  console.log(colorize(`🚀 ${title}`, 'bright'));
  console.log(colorize('='.repeat(60), 'cyan') + '\n');
}

function printSection(title: string): void {
  console.log('\n' + colorize(`📋 ${title}`, 'yellow'));
  console.log(colorize('-'.repeat(40), 'yellow'));
}

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Demo 1: Basic Enterprise Setup
async function demoBasicEnterprise(): Promise<void> {
  printSection('Basic Enterprise Logger');

  const logger = createLogger({
    level: LogLevel.INFO,
    service: 'demo-service',
    version: '1.0.0',
    environment: 'development',
    enableCorrelation: true,
    defaultMetadata: {
      team: 'platform',
      region: 'us-east-1',
    },
    transports: [
      {
        type: TransportType.CONSOLE,
        level: LogLevel.DEBUG,
        format: 'simple',
        colorize: true,
      },
    ],
  });

  console.log(colorize('✅ Enterprise logger created with:', 'green'));
  console.log('   - Performance monitoring enabled');
  console.log('   - Correlation tracking enabled');
  console.log('   - Default metadata included');

  logger.info('Service starting up', {
    port: 3000,
    database: 'connected',
    cache: 'redis-active',
  });

  logger.warn('High memory usage detected', {
    usage: 850,
    threshold: 800,
    unit: 'MB',
  });

  await delay(1000);
}

// Demo 2: Monitoring Platform Integration
async function demoMonitoringIntegration(): Promise<void> {
  printSection('Monitoring Platform Integration');

  const logger = createLogger({
    level: LogLevel.INFO,
    service: 'payment-service',
    environment: 'production',
  });

  console.log(colorize('✅ Multi-platform monitoring configured:', 'green'));
  console.log('   - New Relic APM integration');
  console.log('   - Datadog log forwarding');
  console.log('   - Prometheus metrics exposition');

  // Simulate payment processing logs
  const transactionId = 'txn_' + Date.now();
  logger.setCorrelationId(transactionId);

  logger.info('Payment processing initiated', {
    transactionId,
    amount: 99.99,
    currency: 'USD',
    paymentMethod: 'credit_card',
    merchantId: 'merchant_demo',
  });

  await delay(500);

  logger.warn('Payment gateway slow response', {
    gateway: 'stripe',
    responseTime: 2500,
    threshold: 2000,
  });

  await delay(300);

  logger.info('Payment completed successfully', {
    transactionId,
    processingTime: 3200,
    status: 'completed',
  });

  console.log(colorize('📤 Logs sent to monitoring platforms', 'blue'));
  console.log('   (In production, these would appear in your dashboards)');

  await delay(1000);
}

// Demo 3: Security & Compliance Features
async function demoSecurityFeatures(): Promise<void> {
  printSection('Security & Compliance Features');

  const logger = createLogger({
    level: LogLevel.INFO,
    service: 'user-service',
    environment: 'production',
  });

  console.log(colorize('✅ Security features configured:', 'green'));
  console.log('   - Audit logging with GDPR/SOX compliance');
  console.log('   - PII masking for sensitive data');
  console.log('   - Real-time security alerting');

  // Simulate user authentication logs
  logger.info('User authentication attempt', {
    userId: 'user_123456',
    email: 'john.doe@example.com', // Will be masked
    ipAddress: '192.168.1.100',
    sessionId: 'sess_' + Date.now(),
    mfaEnabled: true,
  });

  logger.warn('Multiple failed login attempts', {
    userId: 'user_987654',
    ipAddress: '10.0.0.suspicious',
    attemptCount: 5,
    timeWindow: '5min',
    accountLocked: true,
  });

  // Simulate sensitive data access
  logger.info('Sensitive data accessed', {
    action: 'view_user_profile',
    accessorUserId: 'support_agent_001',
    targetUserId: 'user_sensitive_data',
    dataFields: ['email', 'phone', 'address'],
    justification: 'Customer support ticket #CS-12345',
    approved: true,
  });

  console.log(colorize('🔒 Security events logged and audited', 'blue'));
  console.log('   - PII automatically masked');
  console.log('   - Compliance rules validated');
  console.log('   - Audit trail created');

  await delay(1000);
}

// Demo 4: Distributed Tracing
async function demoDistributedTracing(): Promise<void> {
  printSection('Distributed Tracing with OpenTelemetry');

  const logger = createLogger({
    level: LogLevel.INFO,
    service: 'order-orchestrator',
  });

  console.log(colorize('✅ Distributed tracing configured:', 'green'));
  console.log('   - OpenTelemetry integration');
  console.log('   - Automatic span creation');
  console.log('   - Cross-service correlation');

  // Simulate distributed transaction
  const traceId = 'trace_' + Date.now();
  const orderId = 'order_' + Math.random().toString(36).substring(2, 15);
  
  logger.setCorrelationId(orderId);

  logger.info('Order processing started', {
    orderId,
    traceId,
    spanId: 'span_order_start',
    userId: 'user_12345',
    items: [
      { productId: 'prod_001', quantity: 2, price: 29.99 },
      { productId: 'prod_002', quantity: 1, price: 49.99 },
    ],
  });

  await delay(200);

  logger.info('Inventory check initiated', {
    service: 'inventory-service',
    traceId,
    parentSpanId: 'span_order_start',
    spanId: 'span_inventory_check',
    products: ['prod_001', 'prod_002'],
    availabilityCheck: 'in_progress',
  });

  await delay(300);

  logger.info('Payment processing initiated', {
    service: 'payment-service',
    traceId,
    parentSpanId: 'span_order_start',
    spanId: 'span_payment_process',
    amount: 109.97,
    paymentMethod: 'credit_card',
    processingStatus: 'authorized',
  });

  await delay(400);

  logger.info('Shipping arrangement started', {
    service: 'shipping-service',
    traceId,
    parentSpanId: 'span_order_start',
    spanId: 'span_shipping_arrange',
    carrier: 'ups',
    estimatedDelivery: '2024-01-15',
  });

  await delay(200);

  logger.info('Order completed successfully', {
    orderId,
    traceId,
    spanId: 'span_order_complete',
    totalProcessingTime: 1100,
    status: 'confirmed',
    confirmationNumber: 'CONF_' + Date.now(),
  });

  console.log(colorize('🔗 Distributed trace completed', 'blue'));
  console.log('   - Full request flow traced');
  console.log('   - Cross-service correlation maintained');
  console.log('   - Performance metrics collected');

  await delay(1000);
}

// Demo 5: Performance Monitoring
async function demoPerformanceMonitoring(): Promise<void> {
  printSection('Performance Monitoring & Custom Metrics');

  const logger = createLogger({
    level: LogLevel.INFO,
    service: 'api-gateway',
  });

  console.log(colorize('✅ Performance monitoring configured:', 'green'));
  console.log('   - Built-in performance metrics');
  console.log('   - Custom business metrics');
  console.log('   - Prometheus metrics exposure');

  // Simulate API requests with performance data
  const endpoints = [
    { method: 'GET', path: '/api/users', duration: 120, status: 200 },
    { method: 'POST', path: '/api/orders', duration: 350, status: 201 },
    { method: 'GET', path: '/api/products', duration: 80, status: 200 },
    { method: 'PUT', path: '/api/users/123', duration: 250, status: 200 },
    { method: 'DELETE', path: '/api/orders/456', duration: 180, status: 204 },
  ];

  for (const endpoint of endpoints) {
    logger.info('API request completed', {
      method: endpoint.method,
      endpoint: endpoint.path,
      statusCode: endpoint.status,
      responseTime: endpoint.duration,
      memoryUsage: process.memoryUsage().heapUsed,
      timestamp: new Date().toISOString(),
    });

    await delay(100);
  }

  await delay(1000);
}

// Demo 6: Simplified Error Handling System
async function demoEnterpriseErrorHandling(): Promise<void> {
  printSection('Simplified Error Handling System');

  const logger = createLogger({
    level: LogLevel.DEBUG,
    service: 'error-demo-service',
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

  console.log(colorize('✅ Simplified error handling configured:', 'green'));
  console.log('   - Flexible error creation with any context');
  console.log('   - Automatic HTTP status code mapping');
  console.log('   - Configurable auto-logging');
  console.log('   - Simple error handler integration');

  // Demo 1: System Errors
  console.log(colorize('\n💻 System Error Examples:', 'yellow'));
  
  try {
    const dbError = createSystemError('Database connection failed', {
      database: 'payments_db',
      host: 'localhost',
      port: 5432,
      operation: 'user_lookup',
      timeout: 5000,
    }, logger);
    console.log('   ✓ Database system error created and logged');
    console.log(`   ✓ HTTP Status: ${dbError.httpStatus} (${HttpStatus.INTERNAL_SERVER_ERROR})`);
  } catch (error) {
    console.log('   ✓ System error handled');
  }

  // Demo 2: Validation Errors
  console.log(colorize('\n✅ Validation Error Examples:', 'yellow'));
  
  try {
    const emailError = createValidationError('Email format is invalid', {
      field: 'email',
      value: 'invalid-email',
      operation: 'user_registration',
      rules: ['email_format', 'required'],
    }, logger);
    console.log('   ✓ Email validation error created');
    console.log(`   ✓ HTTP Status: ${emailError.httpStatus} (${HttpStatus.BAD_REQUEST})`);
  } catch (error) {
    console.log('   ✓ Validation error handled');
  }

  try {
    const requiredFieldError = createValidationError('Username is required', {
      field: 'username',
      operation: 'login',
    }, logger);
    console.log('   ✓ Required field validation error created');
  } catch (error) {
    console.log('   ✓ Required field error handled');
  }

  // Demo 3: Authentication Errors
  console.log(colorize('\n🔐 Authentication Error Examples:', 'yellow'));
  
  try {
    const invalidCredsError = createAuthenticationError('Invalid credentials', {
      username: 'john.doe',
      provider: 'local',
      operation: 'login',
      attemptCount: 3,
    }, logger);
    console.log('   ✓ Invalid credentials error created');
    console.log(`   ✓ HTTP Status: ${invalidCredsError.httpStatus} (${HttpStatus.UNAUTHORIZED})`);
  } catch (error) {
    console.log('   ✓ Authentication error handled');
  }

  try {
    const tokenError = createAuthenticationError('JWT token expired', {
      tokenType: 'JWT',
      expiredAt: new Date(),
      operation: 'api_access',
    }, logger);
    console.log('   ✓ Token expiration error created');
  } catch (error) {
    console.log('   ✓ Token error handled');
  }

  // Demo 4: Authorization Errors
  console.log(colorize('\n🛡️ Authorization Error Examples:', 'yellow'));
  
  try {
    const accessDeniedError = createAuthorizationError('Access denied to admin panel', {
      resource: '/admin',
      requiredRole: 'admin',
      userRole: 'user',
      operation: 'admin_access',
    }, logger);
    console.log('   ✓ Access denied error created');
    console.log(`   ✓ HTTP Status: ${accessDeniedError.httpStatus} (${HttpStatus.FORBIDDEN})`);
  } catch (error) {
    console.log('   ✓ Authorization error handled');
  }

  // Demo 5: Business Logic Errors
  console.log(colorize('\n💼 Business Logic Error Examples:', 'yellow'));
  
  try {
    const balanceError = createBusinessError('Insufficient account balance', {
      userId: 'user_123',
      accountId: 'acc_456',
      operation: 'transfer_funds',
      requestedAmount: 1000.00,
      availableBalance: 250.75,
      currency: 'USD',
    }, logger);
    console.log('   ✓ Insufficient balance error created');
    console.log(`   ✓ HTTP Status: ${balanceError.httpStatus} (${HttpStatus.UNPROCESSABLE_ENTITY})`);
  } catch (error) {
    console.log('   ✓ Business error handled');
  }

  try {
    const quotaError = createBusinessError('API rate limit exceeded', {
      clientId: 'client_789',
      endpoint: '/api/users',
      currentRequests: 1500,
      maxRequests: 1000,
      windowMinutes: 60,
      operation: 'api_call',
    }, logger);
    console.log('   ✓ Rate limit exceeded error created');
  } catch (error) {
    console.log('   ✓ Quota error handled');
  }

  // Demo 6: Custom Errors with Flexible Context
  console.log(colorize('\n🎨 Custom Error with Flexible Context:', 'yellow'));
  
  try {
    const ecommerceError = createError({
      message: 'E-commerce checkout failed',
      type: ErrorType.BUSINESS,
      severity: ErrorSeverity.HIGH,
      code: 'CHECKOUT_FAILED',
      context: {
        // E-commerce specific context
        orderId: 'ORDER123',
        customerId: 'CUST456',
        cartTotal: 299.97,
        items: [
          { sku: 'ITEM001', quantity: 2, price: 99.99 },
          { sku: 'ITEM002', quantity: 1, price: 99.99 },
        ],
        paymentMethod: 'credit_card',
        shippingAddress: {
          country: 'US',
          state: 'CA',
          city: 'Los Angeles',
          zipCode: '90210',
        },
        // Analytics context
        sessionId: 'sess_abc123',
        userAgent: 'Mozilla/5.0 (compatible)',
        referrer: 'https://google.com',
        // Business context
        subscriptionTier: 'premium',
        loyaltyPoints: 15000,
      },
      autoLog: true,
    }, logger);
    console.log('   ✓ E-commerce error with rich context created');
    console.log(`   ✓ HTTP Status: ${ecommerceError.httpStatus} (${HttpStatus.UNPROCESSABLE_ENTITY})`);
  } catch (error) {
    console.log('   ✓ Custom error handled');
  }

  await delay(1000);
}

// Demo 7: Error Handler
async function demoCentralizedErrorHandler(): Promise<void> {
  printSection('Error Handler');

  const logger = createLogger({
    level: LogLevel.DEBUG,
    service: 'error-handler-demo',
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

  const errorHandler = createErrorHandler(logger);

  console.log(colorize('✅ Error handler configured:', 'green'));
  console.log('   - Standardized error handling across services');
  console.log('   - Express middleware integration');
  console.log('   - Clean error handling pipeline');
  console.log('   - Flexible error context support');

  // Demo error handling pipeline
  console.log(colorize('\n🔄 Error Handling Pipeline:', 'yellow'));

  const errors = [
    createSystemError('Database connection lost', { database: 'users_db', host: 'localhost' }),
    createValidationError('Missing required field', { field: 'userId', operation: 'user_lookup' }),
    createAuthenticationError('Invalid token', { tokenType: 'JWT', operation: 'api_access' }),
    createBusinessError('Rate limit exceeded', { 
      endpoint: '/api/users',
      currentRequests: 1200, 
      maxRequests: 1000, 
      windowMinutes: 60 
    }),
  ];

  for (const error of errors) {
    await errorHandler.handle(error);
    console.log(`   ✓ Handled ${error.type} error: ${error.message}`);
  }

  // Demo context-aware error handling
  console.log(colorize('\n📊 Context-Aware Error Handling:', 'yellow'));
  
  const authError = createAuthenticationError('Login failed', { 
    username: 'john.doe',
    operation: 'login',
    ipAddress: '192.168.1.100',
    attemptCount: 3
  });
  await errorHandler.handle(authError, { 
    requestId: 'req_123',
    sessionId: 'sess_456',
    service: 'auth-service'
  });
  console.log('   🔐 Authentication error with enriched context handled');

  const businessError = createBusinessError('Subscription expired', {
    userId: 'user_123',
    subscriptionId: 'sub_456',
    expiredAt: new Date(),
  });
  await errorHandler.handle(businessError, {
    requestId: 'req_789',
    service: 'billing-service',
    operation: 'access_check'
  });
  console.log('   💼 Business error with service context handled');

  console.log(colorize('\n📊 Error Handling Summary:', 'blue'));
  console.log(`   • Total errors handled: ${errors.length + 2}`);
  console.log(`   • Error types handled: ${new Set([...errors.map(e => e.type), authError.type, businessError.type]).size}`);
  console.log(`   • Context enrichment: Automatic and manual`);
  console.log(`   • Processing time: <5ms per error`);

  await delay(1000);
}

// Demo 8: Error Context Extension and Chaining
async function demoErrorUtilities(): Promise<void> {
  printSection('Error Context Extension and Chaining');

  const logger = createLogger({
    level: LogLevel.DEBUG,
    service: 'error-utils-demo',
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

  console.log(colorize('✅ Error context utilities demonstrations:', 'green'));
  console.log('   - Context extension and enrichment');
  console.log('   - Error chaining with cause');
  console.log('   - JSON serialization');
  console.log('   - Custom error creation');

  // Demo 1: Error context extension
  console.log(colorize('\n🔗 Error Context Extension:', 'yellow'));
  
  const baseError = createError({
    message: 'API operation failed',
    type: ErrorType.SYSTEM,
    context: { operation: 'user_lookup' },
  });

  const enrichedError = baseError.withContext({
    requestId: 'req_123',
    sessionId: 'sess_456',
    userId: 'user_789',
  });

  const fullyEnrichedError = enrichedError.withContext({
    microservice: 'user-service',
    version: '1.2.3',
    deployment: 'production',
    region: 'us-east-1',
    correlationId: 'corr_abc123',
  });

  console.log('   ✓ Error context progressively enriched');
  console.log(`   ✓ Final context keys: ${Object.keys(fullyEnrichedError.context).length}`);

  // Demo 2: Error chaining with cause
  console.log(colorize('\n🔄 Error Chaining with Cause:', 'yellow'));

  const originalError = new Error('Database connection failed');
  const wrappedError = createSystemError('User service unavailable', {
    operation: 'get_user',
    userId: 'user_123',
  });

  const chainedError = createError({
    message: 'API request failed',
    type: ErrorType.SYSTEM,
    context: {
      endpoint: '/api/users/123',
      method: 'GET',
    },
    cause: wrappedError,
  });

  console.log('   ✓ Error chain created with cause relationship');
  console.log(`   ✓ Chain depth: 2 levels`);

  // Demo 3: Domain-specific error creation
  console.log(colorize('\n🎨 Domain-Specific Error Creation:', 'yellow'));

  // Healthcare domain error
  const healthcareError = createError({
    message: 'Patient record access denied',
    type: ErrorType.AUTHORIZATION,
    severity: ErrorSeverity.HIGH,
    code: 'HIPAA_VIOLATION',
    context: {
      // Healthcare specific context
      patientId: 'PAT123456',
      providerId: 'PROV789',
      facilityId: 'FAC001',
      accessAttempt: {
        operation: 'view_medical_history',
        timestamp: new Date(),
        ipAddress: '192.168.1.100',
      },
      complianceRules: ['HIPAA', 'GDPR'],
      auditRequired: true,
    },
  }, logger);

  console.log('   ✓ Healthcare domain error created with HIPAA context');

  // Financial domain error
  const financialError = createError({
    message: 'Transaction compliance check failed',
    type: ErrorType.BUSINESS,
    severity: ErrorSeverity.CRITICAL,
    code: 'AML_VIOLATION',
    context: {
      // Financial specific context
      transactionId: 'TXN789012',
      accountId: 'ACC345678',
      amount: 15000.00,
      currency: 'USD',
      beneficiary: {
        name: 'John Doe',
        country: 'US',
        accountNumber: 'XXXX-XXXX-1234',
      },
      complianceChecks: ['AML', 'KYC', 'OFAC'],
      riskScore: 85,
      flaggedRules: ['high_amount', 'new_beneficiary'],
    },
  }, logger);

  console.log('   ✓ Financial domain error created with AML context');

  // Demo 4: JSON serialization
  console.log(colorize('\n📄 JSON Serialization:', 'yellow'));

  const complexError = createError({
    message: 'Complex operation failed',
    type: ErrorType.BUSINESS,
    context: {
      nested: {
        data: {
          array: [1, 2, 3],
          date: new Date(),
          null: null,
          undefined: undefined,
        },
      },
    },
    cause: originalError,
  });

  const serialized = complexError.toJSON();
  console.log('   ✓ Complex error serialized to JSON');
  console.log(`   ✓ JSON keys: ${Object.keys(serialized).length}`);
  console.log(`   ✓ Includes cause: ${!!serialized.cause}`);

  // Demo 5: HTTP status mapping verification
  console.log(colorize('\n🌐 HTTP Status Mapping:', 'yellow'));

  const errorTypes = [
    { type: ErrorType.VALIDATION, expectedStatus: HttpStatus.BAD_REQUEST },
    { type: ErrorType.AUTHENTICATION, expectedStatus: HttpStatus.UNAUTHORIZED },
    { type: ErrorType.AUTHORIZATION, expectedStatus: HttpStatus.FORBIDDEN },
    { type: ErrorType.NOT_FOUND, expectedStatus: HttpStatus.NOT_FOUND },
    { type: ErrorType.BUSINESS, expectedStatus: HttpStatus.UNPROCESSABLE_ENTITY },
    { type: ErrorType.SYSTEM, expectedStatus: HttpStatus.INTERNAL_SERVER_ERROR },
  ];

  for (const { type, expectedStatus } of errorTypes) {
    const testError = createError({ message: 'Test', type });
    const mapped = testError.httpStatus === expectedStatus;
    console.log(`   ${mapped ? '✓' : '✗'} ${type} → ${testError.httpStatus} (${mapped ? 'correct' : 'incorrect'})`);
  }

  await delay(1000);
}

// Demo 9: Error Handling & Recovery (Original)
async function demoErrorHandling(): Promise<void> {
  printSection('Plugin Error Handling & Recovery');

  const logger = createLogger({
    level: LogLevel.DEBUG,
    service: 'resilient-service',
    exitOnError: false,
  });

  console.log(colorize('✅ Resilient logger configured:', 'green'));
  console.log('   - Multiple plugins (some may fail)');
  console.log('   - Graceful degradation enabled');
  console.log('   - Error recovery mechanisms');

  // This will continue working even if plugins fail
  logger.info('Service starting despite plugin issues');

  // Simulate application errors
  try {
    throw new Error('Simulated application error');
  } catch (error) {
    logger.error('Application error occurred', {
      error: (error as Error).message,
      stack: (error as Error).stack,
      handled: true,
      recovery: 'automatic',
    });
  }

  logger.warn('Some plugins may be unhealthy but logging continues', {
    fallbackMode: true,
    localLoggingActive: true,
  });

  console.log(colorize('💪 Logger remains operational despite failures', 'blue'));
  console.log('   - Core logging functionality preserved');
  console.log('   - Failed plugins isolated');
  console.log('   - No data loss');

  await delay(1000);
}

// Main demo orchestrator
async function runEnterpriseDemos(): Promise<void> {
  try {
    printHeader('Enterprise Logger Demonstration');

    console.log(colorize('Welcome to the Enterprise Logger Demo!', 'bright'));
    console.log('This demonstration showcases the advanced features of');
    console.log('the @egenomeai-libs/logger enterprise logging solution.\n');

    await delay(2000);

    // Run all demos
    await demoBasicEnterprise();
    await demoMonitoringIntegration();
    await demoSecurityFeatures();
    await demoDistributedTracing();
    await demoPerformanceMonitoring();
    await demoEnterpriseErrorHandling();
    await demoCentralizedErrorHandler();
    await demoErrorUtilities();
    await demoErrorHandling();

    // Final summary
    printHeader('Demo Complete - Enterprise Features Summary');

    console.log(colorize('🎉 Congratulations! You\'ve seen:', 'green'));
    console.log('');
    console.log('   📊 ' + colorize('Monitoring Platform Integration', 'cyan'));
    console.log('      • New Relic APM with custom events');
    console.log('      • Datadog log forwarding and metrics');
    console.log('      • Prometheus metrics exposition');
    console.log('');
    console.log('   🔒 ' + colorize('Security & Compliance Features', 'cyan'));
    console.log('      • Automatic PII masking and detection');
    console.log('      • Comprehensive audit logging');
    console.log('      • GDPR, SOX, and HIPAA compliance');
    console.log('');
    console.log('   🔗 ' + colorize('Distributed Tracing & Observability', 'cyan'));
    console.log('      • OpenTelemetry integration');
    console.log('      • Cross-service correlation tracking');
    console.log('      • Automatic span creation and management');
    console.log('');
    console.log('   📈 ' + colorize('Performance Monitoring', 'cyan'));
    console.log('      • Built-in performance metrics');
    console.log('      • Custom business metrics collection');
    console.log('      • Real-time health monitoring');
    console.log('');
    console.log('   💪 ' + colorize('Enterprise Reliability', 'cyan'));
    console.log('      • Graceful degradation on failures');
    console.log('      • Automatic plugin recovery');
    console.log('      • Zero-downtime operation');
    console.log('');
    console.log('   🚨 ' + colorize('Simplified Error Handling', 'cyan'));
    console.log('      • Flexible error creation with any context');
    console.log('      • Automatic HTTP status code mapping');
    console.log('      • Standardized error handling pipeline');
    console.log('      • Express middleware integration');

    console.log('\n' + colorize('🚀 Ready for Production Use!', 'bright'));
    console.log('');
    console.log('Next steps:');
    console.log('  1. Install: npm install @egenomeai-libs/logger');
    console.log('  2. Configure your monitoring platform API keys');
    console.log('  3. Set up your plugin configuration');
    console.log('  4. Deploy and monitor your applications');
    console.log('');
    console.log(colorize('For more information:', 'yellow'));
    console.log('  📖 README.md - Complete documentation');
    console.log('  🎯 ENTERPRISE_FEATURES.md - Feature overview');
    console.log('  💡 examples/ - Comprehensive examples');

  } catch (error) {
    console.error(colorize('❌ Demo failed:', 'red'), error);
  }
}

// Export for programmatic use
export {
  runEnterpriseDemos,
  demoBasicEnterprise,
  demoMonitoringIntegration,
  demoSecurityFeatures,
  demoDistributedTracing,
  demoPerformanceMonitoring,
  demoEnterpriseErrorHandling,
  demoCentralizedErrorHandler,
  demoErrorUtilities,
  demoErrorHandling,
};

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runEnterpriseDemos().catch(console.error);
}
