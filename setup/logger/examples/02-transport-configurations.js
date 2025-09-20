#!/usr/bin/env node

/**
 * @file Transport Configuration Patterns
 * This script demonstrates various transport configurations for the eGenomeAI logger library.
 * Shows console transport, Winston integration, and multiple transport setups.
 */

import {
  createLogger,
  LogLevel,
  TransportType,
  LogFormat,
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
  console.log(`🚛 ${title}`);
  console.log(`${'='.repeat(60)}`);
}

/**
 * Console Transport Configurations
 */
async function consoleTransportExamples() {
  displayHeader('Console Transport Configurations');
  
  try {
    console.log('✅ Setting up console transport examples...');

    // 1. Basic console transport
    console.log('\n🔸 Basic Console Transport:');
    const basicConsoleLogger = createLogger({
      level: LogLevel.INFO,
      service: 'console-basic',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.INFO,
          format: 'simple',
          colorize: true,
        },
      ],
    });

    basicConsoleLogger.info('Basic console transport message', { 
      transport: 'console',
      format: 'simple',
      colorized: true 
    });

    // 2. JSON formatted console transport
    console.log('\n🔸 JSON Formatted Console Transport:');
    const jsonConsoleLogger = createLogger({
      level: LogLevel.DEBUG,
      service: 'console-json',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.DEBUG,
          format: 'json',
          colorize: false,
        },
      ],
    });

    jsonConsoleLogger.info('JSON formatted console message', { 
      transport: 'console',
      format: 'json',
      structured: true,
      metadata: {
        component: 'transport-demo',
        version: '1.0.0',
      }
    });

    // 3. Colorized detailed console transport
    console.log('\n🔸 Colorized Detailed Console Transport:');
    const colorizedLogger = createLogger({
      level: LogLevel.DEBUG,
      service: 'console-colorized',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.DEBUG,
          format: 'detailed',
          colorize: true,
        },
      ],
    });

    colorizedLogger.debug('Debug message with colors', { component: 'transport' });
    colorizedLogger.info('Info message with colors', { status: 'active' });
    colorizedLogger.warn('Warning message with colors', { threshold: 'exceeded' });
    colorizedLogger.error('Error message with colors', { code: 'TRANSPORT_001' });

    console.log('\n✅ Console transport examples completed successfully');

  } catch (error) {
    console.error('\n❌ Console transport examples failed:', error.message);
    throw error;
  }
}

/**
 * Winston Transport Configurations
 */
async function winstonTransportExamples() {
  displayHeader('Winston Transport Configurations');
  
  try {
    console.log('✅ Setting up Winston transport examples...');

    // 1. Basic Winston file transport
    console.log('\n🔸 Basic Winston File Transport:');
    const fileLogger = createLogger({
      level: LogLevel.INFO,
      service: 'winston-file',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.INFO,
          format: 'simple',
          colorize: true,
        },
        {
          type: TransportType.WINSTON,
          level: LogLevel.INFO,
          winstonConfig: {
            filename: 'logs/app.log',
            format: 'json',
            maxSize: '10MB',
            maxFiles: 5,
          },
        },
      ],
    });

    fileLogger.info('Message logged to both console and file', { 
      transport: 'winston-file',
      destination: 'logs/app.log',
      format: 'json' 
    });

    fileLogger.warn('Warning message to file', { 
      component: 'file-transport',
      severity: 'medium' 
    });

    // 2. Winston with custom format
    console.log('\n🔸 Winston Custom Format Transport:');
    const customFormatLogger = createLogger({
      level: LogLevel.DEBUG,
      service: 'winston-custom',
      transports: [
        {
          type: TransportType.WINSTON,
          level: LogLevel.DEBUG,
          winstonConfig: {
            filename: 'logs/custom-format.log',
            format: 'combined', // Winston's combined format
            datePattern: 'YYYY-MM-DD',
          },
        },
      ],
    });

    customFormatLogger.info('Custom formatted Winston message', { 
      feature: 'custom-format',
      timestamp: new Date().toISOString() 
    });

    // 3. Winston with multiple files (different levels)
    console.log('\n🔸 Winston Multi-Level File Transport:');
    const multiLevelLogger = createLogger({
      level: LogLevel.DEBUG,
      service: 'winston-multi',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.INFO,
          format: 'simple',
          colorize: true,
        },
        {
          type: TransportType.WINSTON,
          level: LogLevel.ERROR,
          winstonConfig: {
            filename: 'logs/errors.log',
            format: 'json',
            handleExceptions: true,
          },
        },
        {
          type: TransportType.WINSTON,
          level: LogLevel.INFO,
          winstonConfig: {
            filename: 'logs/combined.log',
            format: 'json',
            maxSize: '20MB',
            maxFiles: 10,
          },
        },
      ],
    });

    multiLevelLogger.info('Info message to combined log', { transport: 'multi-level' });
    multiLevelLogger.error('Error message to both error and combined logs', { 
      error: 'TRANSPORT_ERROR',
      severity: 'high' 
    });

    console.log('\n📁 Log files created:');
    console.log('   • logs/app.log - Basic file logging');
    console.log('   • logs/custom-format.log - Custom format logging');
    console.log('   • logs/errors.log - Error-only logging');
    console.log('   • logs/combined.log - All levels logging');

    console.log('\n✅ Winston transport examples completed successfully');

  } catch (error) {
    console.error('\n❌ Winston transport examples failed:', error.message);
    console.error('Note: Winston transports may fail if winston is not installed or logs directory does not exist');
    // Don't throw error for Winston failures as it's optional
  }
}

/**
 * Multiple Transport Configurations
 */
async function multipleTransportExamples() {
  displayHeader('Multiple Transport Configurations');
  
  try {
    console.log('✅ Setting up multiple transport configurations...');

    // 1. Development configuration (console + file)
    console.log('\n🔸 Development Configuration:');
    const devLogger = createLogger({
      level: LogLevel.DEBUG,
      service: 'dev-multi-transport',
      environment: 'development',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.DEBUG,
          format: 'simple',
          colorize: true,
        },
        {
          type: TransportType.WINSTON,
          level: LogLevel.INFO,
          winstonConfig: {
            filename: 'logs/development.log',
            format: 'json',
          },
        },
      ],
    });

    devLogger.debug('Development debug message', { environment: 'dev' });
    devLogger.info('Development info message', { feature: 'multi-transport' });
    devLogger.warn('Development warning message', { component: 'transport-config' });

    // 2. Production configuration (minimal console + comprehensive file)
    console.log('\n🔸 Production Configuration:');
    const prodLogger = createLogger({
      level: LogLevel.INFO,
      service: 'prod-multi-transport',
      environment: 'production',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.ERROR, // Only errors to console in production
          format: 'json',
          colorize: false,
        },
        {
          type: TransportType.WINSTON,
          level: LogLevel.INFO, // All info+ to file
          winstonConfig: {
            filename: 'logs/production.log',
            format: 'json',
            maxSize: '50MB',
            maxFiles: 20,
            compress: true,
          },
        },
      ],
    });

    prodLogger.info('Production info message', { environment: 'prod' });
    prodLogger.warn('Production warning message', { alert: 'threshold_exceeded' });
    prodLogger.error('Production error message', { 
      error: 'CRITICAL_FAILURE',
      environment: 'prod' 
    });

    // 3. High-performance configuration (minimal transports)
    console.log('\n🔸 High-Performance Configuration:');
    const perfLogger = createLogger({
      level: LogLevel.WARN, // Higher threshold for performance
      service: 'perf-multi-transport',
      environment: 'production',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.ERROR,
          format: 'simple',
          colorize: false,
        },
      ],
    });

    perfLogger.warn('High-performance warning', { optimization: 'minimal_logging' });
    perfLogger.error('High-performance error', { 
      critical: true,
      performance_impact: 'minimal' 
    });

    console.log('\n📊 Transport Statistics Summary:');
    console.log('   • Development: 2 transports (console + file)');
    console.log('   • Production: 2 transports (minimal console + comprehensive file)');
    console.log('   • High-Performance: 1 transport (error-only console)');

    console.log('\n✅ Multiple transport examples completed successfully');

  } catch (error) {
    console.error('\n❌ Multiple transport examples failed:', error.message);
    throw error;
  }
}

/**
 * Transport Performance Testing
 */
async function transportPerformanceExamples() {
  displayHeader('Transport Performance Testing');
  
  try {
    console.log('✅ Setting up transport performance testing...');

    // Performance test logger
    const perfTestLogger = createLogger({
      level: LogLevel.INFO,
      service: 'transport-perf-test',
      transports: [
        {
          type: TransportType.CONSOLE,
          level: LogLevel.INFO,
          format: 'simple',
          colorize: false, // Disable colors for performance
        },
      ],
    });

    console.log('\n🔸 Performance Testing:');
    
    // Test batch logging performance
    const startTime = Date.now();
    const testMessages = 100;
    
    for (let i = 0; i < testMessages; i++) {
      perfTestLogger.info(`Performance test message ${i + 1}`, { 
        messageId: i + 1,
        batchSize: testMessages,
        timestamp: Date.now() 
      });
    }
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    const throughput = Math.round((testMessages / duration) * 1000);

    console.log(`\n📊 Performance Test Results:`);
    console.log(`   • Messages logged: ${testMessages}`);
    console.log(`   • Duration: ${duration}ms`);
    console.log(`   • Throughput: ${throughput} messages/second`);
    console.log(`   • Average per message: ${(duration / testMessages).toFixed(2)}ms`);

    console.log('\n✅ Transport performance testing completed successfully');

  } catch (error) {
    console.error('\n❌ Transport performance testing failed:', error.message);
    throw error;
  }
}

/**
 * Main function to run all transport configuration examples
 */
async function runTransportConfigurations() {
  console.log('🚀 eGenomeAI Logger Library - Transport Configuration Examples\n');
  console.log('This demo shows various transport configurations including console and Winston integrations.');
  
  try {
    await consoleTransportExamples();
    await winstonTransportExamples();
    await multipleTransportExamples();
    await transportPerformanceExamples();
    
    console.log('\n🎉 All transport configuration patterns completed successfully!');
    console.log('\n🚀 Next steps:');
    console.log('  • Try error handling: npm run error-handling');
    console.log('  • Explore correlation tracing: npm run correlation-tracing');
    console.log('  • Run full demo: npm run demo');

  } catch (error) {
    console.error('\n💥 Transport configuration demo failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runTransportConfigurations();
}

export {
  runTransportConfigurations,
  consoleTransportExamples,
  winstonTransportExamples,
  multipleTransportExamples,
  transportPerformanceExamples,
};
