import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import 'reflect-metadata';

import {
  Logger,
  LoggerFactory,
  ConsoleTransport,
  createLogger,
  getDefaultLogger,
  setupDevelopmentLogging,
  LogLevel,
} from '../src/index';

describe('Logger', () => {
  let logger: Logger;
  let mockTransport: any;

  beforeEach(() => {
    mockTransport = {
      write: vi.fn().mockResolvedValue(undefined),
      setLevel: vi.fn(),
      getLevel: vi.fn().mockReturnValue(LogLevel.INFO),
      canLog: vi.fn().mockReturnValue(true),
      close: vi.fn().mockResolvedValue(undefined),
    };

    logger = new Logger(
      {
        level: LogLevel.DEBUG,
        service: 'test-service',
      },
      [mockTransport]
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create logger with default config', () => {
    const defaultLogger = new Logger();
    expect(defaultLogger).toBeInstanceOf(Logger);
  });

  it('should log messages at different levels', async () => {
    logger.info('Test info message', { userId: '123' });
    logger.error('Test error message', { userId: '456' }, new Error('Test error'));
    logger.debug('Test debug message');

    // Wait for async writes
    await new Promise(resolve => setTimeout(resolve, 10));

    expect(mockTransport.write).toHaveBeenCalledTimes(3);

    const {calls} = mockTransport.write.mock;
    expect(calls[0][0]).toMatchObject({
      level: LogLevel.INFO,
      message: 'Test info message',
      metadata: expect.objectContaining({ userId: '123' }),
    });

    expect(calls[1][0]).toMatchObject({
      level: 'error',
      message: 'Test error message',
      metadata: expect.objectContaining({ userId: '456' }),
    });

    expect(calls[2][0]).toMatchObject({
      level: LogLevel.DEBUG,
      message: 'Test debug message',
    });
  });

  it('should respect log level filtering', async () => {
    const infoLogger = new Logger({ level: LogLevel.INFO }, [mockTransport]);

    infoLogger.debug('Debug message'); // Should be filtered out
    infoLogger.info('Info message'); // Should be logged
    infoLogger.error('Error message'); // Should be logged

    await new Promise(resolve => setTimeout(resolve, 10));

    expect(mockTransport.write).toHaveBeenCalledTimes(2);
  });

  it('should handle correlation ID', () => {
    logger.setCorrelationId('test-correlation-id');
    expect(logger.getCorrelationId()).toBe('test-correlation-id');

    logger.clearCorrelationId();
    expect(logger.getCorrelationId()).toBeUndefined();
  });

  it('should create child logger with additional metadata', async () => {
    const childLogger = logger.child({ requestId: 'req-123' });
    childLogger.info('Child logger message');

    await new Promise(resolve => setTimeout(resolve, 10));

    expect(mockTransport.write).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          requestId: 'req-123',
        }),
      })
    );
  });

});

describe('LoggerFactory', () => {
  let factory: LoggerFactory;

  beforeEach(() => {
    factory = new LoggerFactory();
  });

  it('should create logger with configuration', () => {
    const logger = factory.createLogger({
      level: LogLevel.DEBUG,
      service: 'test-service',
    });

    expect(logger).toBeInstanceOf(Logger);
  });

  it('should return singleton default logger', () => {
    const logger1 = factory.getDefaultLogger();
    const logger2 = factory.getDefaultLogger();

    expect(logger1).toBe(logger2);
  });

  it('should create service-specific logger', () => {
    const logger = factory.createServiceLogger('user-service', {
      level: LogLevel.INFO,
    });

    expect(logger).toBeInstanceOf(Logger);
  });
});

describe('ConsoleTransport', () => {
  let transport: ConsoleTransport;
  let originalStdout: any;
  let originalStderr: any;

  beforeEach(() => {
    originalStdout = process.stdout.write;
    originalStderr = process.stderr.write;

    process.stdout.write = vi.fn();
    process.stderr.write = vi.fn();

    transport = new ConsoleTransport(LogLevel.DEBUG, false); // Disable colors for testing
  });

  afterEach(() => {
    process.stdout.write = originalStdout;
    process.stderr.write = originalStderr;
  });

  it('should write info messages to stdout', async () => {
    await transport.write({
      level: LogLevel.INFO,
      message: 'Test message',
      timestamp: new Date(),
    });

    expect(process.stdout.write).toHaveBeenCalled();
    expect(process.stderr.write).not.toHaveBeenCalled();
  });

  it('should write error messages to stderr', async () => {
    await transport.write({
      level: LogLevel.ERROR,
      message: 'Error message',
      timestamp: new Date(),
    });

    expect(process.stderr.write).toHaveBeenCalled();
    expect(process.stdout.write).not.toHaveBeenCalled();
  });

  it('should respect log level filtering', () => {
    transport.setLevel(LogLevel.INFO);

    expect(transport.canLog(LogLevel.ERROR)).toBe(true);
    expect(transport.canLog(LogLevel.INFO)).toBe(true);
    expect(transport.canLog(LogLevel.DEBUG)).toBe(false);
  });
});

describe('Convenience Functions', () => {
  it('should create default logger', () => {
    const logger = getDefaultLogger();
    expect(logger).toBeDefined();
  });

  it('should create logger with config', () => {
    const logger = createLogger({
      level: LogLevel.DEBUG,
      service: 'test-service',
    });

    expect(logger).toBeDefined();
  });

  it('should setup development logging', () => {
    const logger = setupDevelopmentLogging('dev-service');
    expect(logger).toBeDefined();
  });
});

describe('Integration Tests', () => {
  it('should handle complete logging workflow', async () => {
    const mockWrite = vi.fn().mockResolvedValue(undefined);
    const transport = {
      write: mockWrite,
      setLevel: vi.fn(),
      getLevel: vi.fn().mockReturnValue(LogLevel.DEBUG),
      canLog: vi.fn().mockReturnValue(true),
      close: vi.fn().mockResolvedValue(undefined),
    };

    const logger = new Logger(
      {
        level: LogLevel.DEBUG,
        service: 'integration-test',
        enableCorrelation: true,
      },
      [transport]
    );

    // Set correlation ID
    logger.setCorrelationId('integration-test-123');

    // Log various levels
    logger.debug('Debug message', { step: 1 });
    logger.info('Info message', { step: 2 });
    logger.warn('Warning message', { step: 3 });
    logger.error('Error message', { step: 4 }, new Error('Test error'));

    // Create child logger
    const childLogger = logger.child({ component: 'child' });
    childLogger.info('Child message', { step: 5 });

    // Wait for async operations
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(mockWrite).toHaveBeenCalledTimes(5);

    // Verify logs were called with proper structure
    const {calls} = mockWrite.mock;
    calls.forEach(call => {
      const logEntry = call[0];
      expect(logEntry).toHaveProperty('level');
      expect(logEntry).toHaveProperty('message');
      expect(logEntry).toHaveProperty('timestamp');
      expect(logEntry).toHaveProperty('metadata');
    });

    // Verify child logger was called
    const lastCall = calls[calls.length - 1][0];
    expect(lastCall.message).toBe('Child message');
  });
});
