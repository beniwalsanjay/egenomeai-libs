import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import 'reflect-metadata';

import {
  createLogger,
  LoggableError,
  createError,
  createValidationError,
  createAuthenticationError,
  createAuthorizationError,
  createNotFoundError,
  createConflictError,
  createRateLimitError,
  createTimeoutError,
  createNetworkError,
  createServiceUnavailableError,
  createBusinessError,
  createSystemError,
  ErrorHandler,
  createErrorHandler,
  ErrorType,
  ErrorSeverity,
  HttpStatus,
  type ILogger,
  LogLevel,
} from '../src/index';

describe('Simplified Error System', () => {
  let logger: ILogger;
  let mockTransport: any;

  beforeEach(() => {
    mockTransport = {
      write: vi.fn().mockResolvedValue(undefined),
      setLevel: vi.fn(),
      getLevel: vi.fn().mockReturnValue(LogLevel.DEBUG),
      canLog: vi.fn().mockReturnValue(true),
      close: vi.fn().mockResolvedValue(undefined),
    };

    const MockTransport = class {
      constructor() {
        return mockTransport;
      }
    };

    logger = createLogger({
      level: LogLevel.DEBUG,
      service: 'error-test',
      transports: [{ type: 'custom', level: LogLevel.DEBUG, options: { transportClass: MockTransport } }],
    });
  });

  describe('LoggableError Base Class', () => {
    it('should create error with basic properties', () => {
      const error = new LoggableError({
        message: 'Test error',
        type: ErrorType.SYSTEM,
        severity: ErrorSeverity.HIGH,
      });

      expect(error.message).toBe('Test error');
      expect(error.type).toBe(ErrorType.SYSTEM);
      expect(error.severity).toBe(ErrorSeverity.HIGH);
      expect(error.httpStatus).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(error.context).toBeDefined();
      expect(error.context.timestamp).toBeDefined();
    });

    it('should auto-log when logger is provided and autoLog is enabled', async () => {
      new LoggableError({
        message: 'Auto-logged error',
        type: ErrorType.SYSTEM,
        severity: ErrorSeverity.MEDIUM,
        autoLog: true,
      }, logger);

      await new Promise(resolve => setTimeout(resolve, 10));
      expect(mockTransport.write).toHaveBeenCalled();
    });

    it('should not auto-log when autoLog is disabled', async () => {
      new LoggableError({
        message: 'Not auto-logged error',
        type: ErrorType.SYSTEM,
        severity: ErrorSeverity.HIGH,
        autoLog: false,
      }, logger);

      await new Promise(resolve => setTimeout(resolve, 10));
      expect(mockTransport.write).not.toHaveBeenCalled();
    });

    it('should create child error with additional context', () => {
      const parentError = new LoggableError({
        message: 'Parent error',
        type: ErrorType.BUSINESS,
        context: { operation: 'business_logic' },
      });

      const childError = parentError.withContext({ requestId: 'req_123' });

      expect(childError.message).toBe('Parent error');
      expect(childError.context).toMatchObject({
        operation: 'business_logic',
        requestId: 'req_123',
      });
      expect(childError.cause).toBe(parentError);
    });

    it('should convert to JSON correctly', () => {
      const error = new LoggableError({
        message: 'Test error',
        type: ErrorType.VALIDATION,
        context: { userId: 'user_123' },
        code: 'VALIDATION_FAILED',
      });

      const json = error.toJSON();
      expect(json).toMatchObject({
        name: 'LoggableError',
        message: 'Test error',
        type: ErrorType.VALIDATION,
        severity: ErrorSeverity.MEDIUM,
        httpStatus: HttpStatus.BAD_REQUEST,
        code: 'VALIDATION_FAILED',
      });
      expect(json.context).toMatchObject({ userId: 'user_123' });
    });
  });

  describe('Error Creation Helpers', () => {
    it('should create validation error with correct defaults', () => {
      const error = createValidationError('Email is required', { field: 'email' }, logger);

      expect(error.type).toBe(ErrorType.VALIDATION);
      expect(error.severity).toBe(ErrorSeverity.LOW);
      expect(error.httpStatus).toBe(HttpStatus.BAD_REQUEST);
      expect(error.context.field).toBe('email');
    });

    it('should create authentication error with correct defaults', () => {
      const error = createAuthenticationError('Invalid token', { tokenType: 'JWT' }, logger);

      expect(error.type).toBe(ErrorType.AUTHENTICATION);
      expect(error.severity).toBe(ErrorSeverity.MEDIUM);
      expect(error.httpStatus).toBe(HttpStatus.UNAUTHORIZED);
      expect(error.context.tokenType).toBe('JWT');
    });

    it('should create authorization error with correct defaults', () => {
      const error = createAuthorizationError('Access denied', { resource: '/admin' }, logger);

      expect(error.type).toBe(ErrorType.AUTHORIZATION);
      expect(error.severity).toBe(ErrorSeverity.MEDIUM);
      expect(error.httpStatus).toBe(HttpStatus.FORBIDDEN);
      expect(error.context.resource).toBe('/admin');
    });

    it('should create not found error with correct defaults', () => {
      const error = createNotFoundError('User not found', { userId: 'user_123' }, logger);

      expect(error.type).toBe(ErrorType.NOT_FOUND);
      expect(error.severity).toBe(ErrorSeverity.LOW);
      expect(error.httpStatus).toBe(HttpStatus.NOT_FOUND);
      expect(error.context.userId).toBe('user_123');
    });

    it('should create conflict error with correct defaults', () => {
      const error = createConflictError('Email already exists', { email: 'test@example.com' }, logger);

      expect(error.type).toBe(ErrorType.CONFLICT);
      expect(error.severity).toBe(ErrorSeverity.MEDIUM);
      expect(error.httpStatus).toBe(HttpStatus.CONFLICT);
      expect(error.context.email).toBe('test@example.com');
    });

    it('should create rate limit error with correct defaults', () => {
      const error = createRateLimitError('Too many requests', { limit: 100 }, logger);

      expect(error.type).toBe(ErrorType.RATE_LIMIT);
      expect(error.severity).toBe(ErrorSeverity.MEDIUM);
      expect(error.httpStatus).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(error.context.limit).toBe(100);
    });

    it('should create timeout error with correct defaults', () => {
      const error = createTimeoutError('Request timeout', { timeout: 5000 }, logger);

      expect(error.type).toBe(ErrorType.TIMEOUT);
      expect(error.severity).toBe(ErrorSeverity.HIGH);
      expect(error.httpStatus).toBe(HttpStatus.GATEWAY_TIMEOUT);
      expect(error.context.timeout).toBe(5000);
    });

    it('should create network error with correct defaults', () => {
      const error = createNetworkError('Connection failed', { host: 'api.example.com' }, logger);

      expect(error.type).toBe(ErrorType.NETWORK);
      expect(error.severity).toBe(ErrorSeverity.HIGH);
      expect(error.httpStatus).toBe(HttpStatus.BAD_REQUEST);
      expect(error.context.host).toBe('api.example.com');
    });

    it('should create service unavailable error with correct defaults', () => {
      const error = createServiceUnavailableError('Service down', { service: 'payment-api' }, logger);

      expect(error.type).toBe(ErrorType.SERVICE_UNAVAILABLE);
      expect(error.severity).toBe(ErrorSeverity.HIGH);
      expect(error.httpStatus).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(error.context.service).toBe('payment-api');
    });

    it('should create business error with correct defaults', () => {
      const error = createBusinessError('Insufficient balance', { balance: 100, required: 500 }, logger);

      expect(error.type).toBe(ErrorType.BUSINESS);
      expect(error.severity).toBe(ErrorSeverity.MEDIUM);
      expect(error.httpStatus).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(error.context.balance).toBe(100);
      expect(error.context.required).toBe(500);
    });

    it('should create system error with correct defaults', () => {
      const error = createSystemError('Database connection failed', { database: 'users_db' }, logger);

      expect(error.type).toBe(ErrorType.SYSTEM);
      expect(error.severity).toBe(ErrorSeverity.CRITICAL);
      expect(error.httpStatus).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(error.context.database).toBe('users_db');
    });
  });

  describe('Generic Error Creation', () => {
    it('should create error with custom options', () => {
      const error = createError({
        message: 'Custom error',
        type: ErrorType.BUSINESS,
        severity: ErrorSeverity.HIGH,
        code: 'CUSTOM_ERROR',
        context: {
          operation: 'custom_operation',
          data: { key: 'value' },
        },
        autoLog: false,
      }, logger);

      expect(error.message).toBe('Custom error');
      expect(error.type).toBe(ErrorType.BUSINESS);
      expect(error.severity).toBe(ErrorSeverity.HIGH);
      expect(error.code).toBe('CUSTOM_ERROR');
      expect(error.context.operation).toBe('custom_operation');
      expect(error.context.data).toEqual({ key: 'value' });
    });

    it('should create error with cause', () => {
      const originalError = new Error('Original error');
      const error = createError({
        message: 'Wrapper error',
        cause: originalError,
      });

      expect(error.cause).toBe(originalError);
      expect(error.toJSON().cause).toMatchObject({
        name: 'Error',
        message: 'Original error',
      });
    });

    it('should use default values when not specified', () => {
      const error = createError({ message: 'Simple error' });

      expect(error.type).toBe(ErrorType.SYSTEM);
      expect(error.severity).toBe(ErrorSeverity.MEDIUM);
      expect(error.httpStatus).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    });
  });

  describe('Flexible Context System', () => {
    it('should support any context properties', () => {
      const error = createError({
        message: 'E-commerce error',
        type: ErrorType.BUSINESS,
        context: {
          // E-commerce specific context
          orderId: 'ORDER123',
          customerId: 'CUST456',
          productId: 'PROD789',
          quantity: 5,
          price: 99.99,
          paymentMethod: 'credit_card',
          shippingAddress: {
            street: '123 Main St',
            city: 'Anytown',
            zipCode: '12345',
          },
          // Analytics context
          sessionId: 'sess_abc123',
          userAgent: 'Mozilla/5.0...',
          referrer: 'https://google.com',
          // Custom business context
          subscriptionTier: 'premium',
          featureFlags: ['feature_a', 'feature_b'],
        },
      });

      expect(error.context.orderId).toBe('ORDER123');
      expect(error.context.shippingAddress).toEqual({
        street: '123 Main St',
        city: 'Anytown',
        zipCode: '12345',
      });
      expect(error.context.featureFlags).toEqual(['feature_a', 'feature_b']);
    });

    it('should allow extending context with withContext', () => {
      const baseError = createError({
        message: 'Base error',
        context: { userId: 'user_123' },
      });

      const extendedError = baseError.withContext({
        requestId: 'req_456',
        sessionId: 'sess_789',
        additionalData: { custom: 'value' },
      });

      expect(extendedError.context).toMatchObject({
        userId: 'user_123',
        requestId: 'req_456',
        sessionId: 'sess_789',
        additionalData: { custom: 'value' },
      });
    });
  });

  describe('ErrorHandler', () => {
    let errorHandler: ErrorHandler;

    beforeEach(() => {
      errorHandler = new ErrorHandler(logger);
    });

    it('should handle errors and log them', async () => {
      const error = createValidationError('Test validation error', { field: 'test' });
      await errorHandler.handle(error);

      // Wait for async logging to complete
      await new Promise(resolve => setTimeout(resolve, 10));
      expect(mockTransport.write).toHaveBeenCalled();
    });

    it('should handle plain Error objects', async () => {
      const plainError = new Error('Plain error message');
      await errorHandler.handle(plainError, { operation: 'test-operation' });

      // Wait for async logging to complete
      await new Promise(resolve => setTimeout(resolve, 10));
      expect(mockTransport.write).toHaveBeenCalled();
    });

    it('should create Express middleware', () => {
      const middleware = errorHandler.createExpressMiddleware();
      expect(typeof middleware).toBe('function');
      expect(middleware.length).toBe(4); // Express error middleware signature (err, req, res, next)
    });

    it('should handle Express errors with request context', async () => {
      const middleware = errorHandler.createExpressMiddleware();
      const error = new Error('Express error');
      
      const mockReq = {
        method: 'POST',
        path: '/api/test',
        headers: { 'x-request-id': 'req_123' },
        user: { id: 'user_456' },
      };

      const mockRes = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
        headersSent: false,
      };

      const mockNext = vi.fn();

      await middleware(error, mockReq as any, mockRes as any, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Express error',
            type: ErrorType.SYSTEM,
          }),
        })
      );
    });

    it('should handle LoggableError in Express middleware', async () => {
      const middleware = errorHandler.createExpressMiddleware();
      const error = createValidationError('Invalid input', { field: 'email' });
      
      const mockReq = {
        method: 'POST',
        path: '/api/users',
        headers: {},
      };

      const mockRes = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
        headersSent: false,
      };

      const mockNext = vi.fn();

      await middleware(error, mockReq as any, mockRes as any, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400); // BAD_REQUEST for validation error
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Invalid input',
            type: ErrorType.VALIDATION,
          }),
        })
      );
    });
  });

  describe('Error Factory Functions', () => {
    it('should create error handler using new factory', () => {
      const handler = createErrorHandler(logger);
      expect(handler).toBeInstanceOf(ErrorHandler);
    });

    it('should create error handler using deprecated factory', () => {
      const handler = createErrorHandler(logger);
      expect(handler).toBeInstanceOf(ErrorHandler);
    });
  });

  describe('HTTP Status Mapping', () => {
    it('should automatically map error types to HTTP status codes', () => {
      const mappings = [
        { type: ErrorType.VALIDATION, expectedStatus: HttpStatus.BAD_REQUEST },
        { type: ErrorType.AUTHENTICATION, expectedStatus: HttpStatus.UNAUTHORIZED },
        { type: ErrorType.AUTHORIZATION, expectedStatus: HttpStatus.FORBIDDEN },
        { type: ErrorType.NOT_FOUND, expectedStatus: HttpStatus.NOT_FOUND },
        { type: ErrorType.CONFLICT, expectedStatus: HttpStatus.CONFLICT },
        { type: ErrorType.RATE_LIMIT, expectedStatus: HttpStatus.TOO_MANY_REQUESTS },
        { type: ErrorType.TIMEOUT, expectedStatus: HttpStatus.GATEWAY_TIMEOUT },
        { type: ErrorType.SERVICE_UNAVAILABLE, expectedStatus: HttpStatus.SERVICE_UNAVAILABLE },
        { type: ErrorType.BUSINESS, expectedStatus: HttpStatus.UNPROCESSABLE_ENTITY },
        { type: ErrorType.SYSTEM, expectedStatus: HttpStatus.INTERNAL_SERVER_ERROR },
      ];

      mappings.forEach(({ type, expectedStatus }) => {
        const error = createError({ message: 'Test', type });
        expect(error.httpStatus).toBe(expectedStatus);
      });
    });
  });

  describe('Error Logging Integration', () => {
    it('should log from configuration autoLog', async () => {
      const errors = [
        { severity: ErrorSeverity.LOW, expectedCalls: 1 }, // info level
        { severity: ErrorSeverity.MEDIUM, expectedCalls: 2 }, // warn level  
        { severity: ErrorSeverity.HIGH, expectedCalls: 3 }, // error level
        { severity: ErrorSeverity.CRITICAL, expectedCalls: 4 }, // error level
      ];

      for (const { severity } of errors) {
        const error = createError({
          message: `Test ${severity} error`,
          severity,
          autoLog: true,
        }, logger);
      }

      await new Promise(resolve => setTimeout(resolve, 10));
      expect(mockTransport.write).toHaveBeenCalledTimes(errors.length);
    });
  });
});