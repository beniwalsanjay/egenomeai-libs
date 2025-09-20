/**
 * Core Logger Types
 * Type definitions for logger system
 */

/**
 * Log metadata type
 */
export type LogMetadata = Record<string, unknown>;

/**
 * Log query for searching logs
 */
export interface LogQuery {
  /** Start time */
  from?: Date;
  /** End time */
  to?: Date;
  /** Log levels to include */
  levels?: string[];
  /** Service name filter */
  service?: string;
  /** Message pattern */
  message?: string;
  /** Metadata filters */
  metadata?: Record<string, unknown>;
  /** Maximum results */
  limit?: number;
  /** Sort order */
  order?: SortOrder;
}

/**
 * Log query result
 */
export interface LogQueryResult {
  /** Log entries */
  entries: Array<{
    timestamp: Date;
    level: string;
    message: string;
    service?: string;
    correlationId?: string;
    metadata?: LogMetadata;
    error?: Error;
    stack?: string;
  }>;
  /** Total count */
  total: number;
  /** Has more results */
  hasMore: boolean;
}

/**
 * Sort order enum
 */
export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

/**
 * Internal logger state
 */
export interface LoggerState {
  /** Is logger active */
  active: boolean;
  /** Current correlation ID */
  correlationId?: string;
  /** Default metadata */
  defaultMetadata: LogMetadata;
  /** Internal errors (bounded for memory safety) */
  internalErrors: Array<{ timestamp: Date; error: string; stack?: string }>;
}

/**
 * Transport options
 */
export type TransportOptions = Record<string, unknown>;


/**
 * Logger creation options
 */
export interface LoggerCreationOptions {
  /** Service name */
  service?: string;
  /** Environment */
  environment?: string;
  /** Default level */
  level?: string;
  /** Enable features */
  features?: {
    correlation?: boolean;
  };
}

