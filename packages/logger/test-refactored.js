/**
 * Test refactored logger functionality
 */

const { 
  createLogger, 
  createServiceLogger, 
  setupDevelopmentLogging, 
  setupProductionLogging,
  LogLevel, 
  TransportType 
} = require('./dist/index.cjs');

console.log('=== Testing Refactored Logger ===\n');

// Test 1: Basic logger
console.log('1. Basic logger test:');
const basicLogger = createLogger({
  level: LogLevel.DEBUG,
  service: 'test-service',
  transports: [{
    type: TransportType.CONSOLE,
    level: LogLevel.DEBUG,
    colorize: true,
  }]
});

basicLogger.info('Basic logger test message', { component: 'test', version: '1.0.0' });
basicLogger.error('Basic error test', { errorCode: 'TEST_001' }, new Error('Test error'));

// Test 2: Service logger
console.log('\n2. Service logger test:');
const serviceLogger = createServiceLogger('my-service', {
  level: LogLevel.INFO,
  transports: [{
    type: TransportType.CONSOLE,
    colorize: true,
  }]
});

serviceLogger.info('Service logger message', { operation: 'test-operation' });

// Test 3: Child logger with correlation ID
console.log('\n3. Child logger with correlation ID test:');
const childLogger = serviceLogger.child({ requestId: 'req-123', userId: 'user-456' });
childLogger.setCorrelationId('corr-789');
childLogger.info('Child logger message');
console.log('Correlation ID:', childLogger.getCorrelationId());

// Test 4: Development setup
console.log('\n4. Development setup test:');
const devLogger = setupDevelopmentLogging('dev-service');
devLogger.debug('Development logger debug message');
devLogger.warn('Development logger warning');

// Test 5: Winston transport (will fallback to console if winston not installed)
console.log('\n5. Winston transport test:');
const winstonLogger = createLogger({
  service: 'winston-test',
  transports: [{
    type: TransportType.WINSTON,
    level: LogLevel.INFO,
  }]
});

winstonLogger.info('Winston transport test message');

// Test 6: Performance metrics
console.log('\n6. Performance metrics test:');
const metricsLogger = createLogger({
  enablePerformanceMonitoring: true,
});

metricsLogger.info('First log');
metricsLogger.warn('Second log');
metricsLogger.error('Third log with error', {}, new Error('Metrics test error'));

setTimeout(() => {
  const metrics = metricsLogger.getMetrics();
  console.log('Performance metrics:', {
    logCount: metrics.logCount,
    errorCount: metrics.errorCount,
    averageLogTime: metrics.averageLogTime.toFixed(2) + 'ms',
  });
  
  console.log('\n=== All tests completed ===');
}, 100);
