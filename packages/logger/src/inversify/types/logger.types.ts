/**
 * Logger Core Types for Dependency Injection
 */

export const LOGGER_TYPES = {
  ILogger: Symbol.for('ILogger'),
  Logger: Symbol.for('Logger'),
  ILoggerFactory: Symbol.for('ILoggerFactory'),
  LoggerFactory: Symbol.for('LoggerFactory'),
  ILoggerContainer: Symbol.for('ILoggerContainer'),
  LoggerContainer: Symbol.for('LoggerContainer'),
} as const;

export const SERVICE_TYPES = {
  ILoggerService: Symbol.for('ILoggerService'),
  LoggerService: Symbol.for('LoggerService'),
  IErrorHandler: Symbol.for('IErrorHandler'),
  ErrorHandler: Symbol.for('ErrorHandler'),
} as const;

export const TRANSPORT_TYPES = {
  ILogTransport: Symbol.for('ILogTransport'),
  ConsoleTransport: Symbol.for('ConsoleTransport'),
  WinstonTransport: Symbol.for('WinstonTransport'),
} as const;

