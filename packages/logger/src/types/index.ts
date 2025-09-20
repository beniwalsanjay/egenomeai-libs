/**
 * Clean Types Export
 * Modular type system exports
 */

// Enums
export {
  LogLevel,
  TransportType,
  LogFormat,
  SortOrder,
  LOG_LEVEL_PRIORITY,
} from './enums';

// Core interfaces
export type {
  ILogger,
  ILoggerFactory,
  ILogTransport,
  ILogFormatter,
  LoggerConfig,
  TransportConfig,
  LogEntry,
} from './core.interfaces';

// Core types
export type {
  LogMetadata,
  LogQuery,
  LogQueryResult,
  LoggerState,
  TransportOptions,
  LoggerCreationOptions,
} from './core.types';

// Constants
export {
  DEFAULT_CONFIG,
  ERROR_CONFIG,
  TRANSPORT_CONFIG,
} from './constants';
