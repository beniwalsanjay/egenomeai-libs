import { injectable } from 'inversify';
import 'reflect-metadata';

import { LogLevel, LOG_LEVEL_PRIORITY, type ILogTransport, type LogEntry, type ILogFormatter } from '../types';

/**
 * Console log colors for different log levels
 */
const LOG_COLORS: Record<LogLevel, string> = {
  error: '\x1b[31m', // Red
  warn: '\x1b[33m', // Yellow
  info: '\x1b[36m', // Cyan
  http: '\x1b[35m', // Magenta
  verbose: '\x1b[34m', // Blue
  debug: '\x1b[32m', // Green
  silly: '\x1b[37m', // White
};

const RESET_COLOR = '\x1b[0m';

/**
 * Console transport for outputting logs to stdout/stderr
 */
@injectable()
export class ConsoleTransport implements ILogTransport {
  private level: LogLevel;
  private readonly colorize: boolean;
  private readonly formatter: ILogFormatter;

  constructor(
    level: LogLevel = LogLevel.INFO,
    colorize: boolean = true,
    formatter?: ILogFormatter
  ) {
    this.level = level;
    this.colorize = colorize && this.isColorSupported();
    this.formatter = formatter || new DefaultConsoleFormatter(this.colorize);
  }

  /**
   * Check if color output is supported
   */
  private isColorSupported(): boolean {
    return (
      process.stdout.isTTY && process.env.FORCE_COLOR !== '0' && process.env.NO_COLOR === undefined
    );
  }

  /**
   * Write a log entry to the console (with error handling)
   */
  public async write(entry: LogEntry): Promise<void> {
    if (!this.canLog(entry.level)) {
      return;
    }

    try {
      const formattedMessage = this.formatter.format(entry);
      const output = this.isErrorLevel(entry.level) ? process.stderr : process.stdout;

      // Handle potential EPIPE errors gracefully
      if (output.writable) {
        output.write(`${formattedMessage}\n`);
      }
    } catch (error) {
      // Silently ignore write errors to prevent crashes
      // In production, broken pipes are common and shouldn't crash the app
    }
  }

  /**
   * Check if log level is an error level (should go to stderr)
   */
  private isErrorLevel(level: LogLevel): boolean {
    return level === 'error';
  }

  /**
   * Set the minimum log level for this transport
   */
  public setLevel(level: LogLevel): void {
    this.level = level;
  }

  /**
   * Get the current minimum log level
   */
  public getLevel(): LogLevel {
    return this.level;
  }

  /**
   * Check if the transport can handle a specific log level
   */
  public canLog(level: LogLevel): boolean {
    const transportLevelPriority = LOG_LEVEL_PRIORITY[this.level];
    const logLevelPriority = LOG_LEVEL_PRIORITY[level];
    return logLevelPriority <= transportLevelPriority;
  }

  /**
   * Close the transport (no-op for console)
   */
  public async close(): Promise<void> {
    // No cleanup needed for console transport
  }
}

/**
 * Default console formatter with colorization support
 */
class DefaultConsoleFormatter implements ILogFormatter {
  constructor(private readonly colorize: boolean) {}

  /**
   * Format a log entry for console output (optimized)
   */
  public format(entry: LogEntry): string {
    const { level, message, timestamp, metadata } = entry;

    // Use faster timestamp formatting
    const formattedTime = new Date(timestamp).toLocaleString();

    // Prepare level with colors (cache common values)
    const levelDisplay = this.colorize
      ? `${LOG_COLORS[level]}${level.toUpperCase()}${RESET_COLOR}`
      : level.toUpperCase();

    // Build parts array for efficient concatenation
    const parts = [formattedTime, levelDisplay];

    // Add service/correlation info efficiently
    if (metadata?.service) {
      parts.push(`[${metadata.service}]`);
    }
    if (metadata?.correlationId) {
      parts.push(`{${metadata.correlationId}}`);
    }

    // Base log line with efficient join
    let logLine = `${parts.join(' ')}: ${message}`;

    // Handle metadata efficiently
    if (metadata) {
      const inlineFields = [];
      
      // Extract important fields inline without cloning
      if (metadata.userId) {
        inlineFields.push(`user=${metadata.userId}`);
      }
      if (metadata.method && metadata.url) {
        inlineFields.push(`${metadata.method} ${metadata.url}`);
      }
      if (metadata.statusCode) {
        inlineFields.push(`status=${metadata.statusCode}`);
      }
      if (metadata.responseTime) {
        inlineFields.push(`${metadata.responseTime}ms`);
      }

      if (inlineFields.length > 0) {
        logLine += ` [${inlineFields.join(', ')}]`;
      }

      // Only format remaining metadata if there are fields we care about
      const hasAdditionalData = Object.keys(metadata).some(key => 
        !['service', 'correlationId', 'version', 'environment', 'userId', 'method', 'url', 'statusCode', 'responseTime'].includes(key)
      );

      if (hasAdditionalData) {
        // Create filtered metadata object only when needed
        const filteredMetadata = Object.fromEntries(
          Object.entries(metadata).filter(([key]) => 
            !['service', 'correlationId', 'version', 'environment', 'userId', 'method', 'url', 'statusCode', 'responseTime'].includes(key)
          )
        );
        
        if (Object.keys(filteredMetadata).length > 0) {
          logLine += `\n  ${JSON.stringify(filteredMetadata, null, 2)}`;
        }
      }
    }

    // Add error stack if present
    if (entry.error?.stack) {
      logLine += `\n${entry.error.stack}`;
    }

    return logLine;
  }
}

/**
 * Simple console formatter (single line, minimal)
 */
export class SimpleConsoleFormatter implements ILogFormatter {
  constructor(private readonly colorize: boolean = true) {}

  public format(entry: LogEntry): string {
    const { level, message, timestamp, metadata } = entry;

    const formattedTime = new Date(timestamp).toISOString();
    const levelDisplay = this.colorize
      ? `${LOG_COLORS[level]}${level.toUpperCase()}${RESET_COLOR}`
      : level.toUpperCase();

    const correlationId = metadata?.correlationId ? ` [${metadata.correlationId}]` : '';

    return `${formattedTime} ${levelDisplay}${correlationId}: ${message}`;
  }
}

/**
 * JSON console formatter (structured output)
 */
export class JsonConsoleFormatter implements ILogFormatter {
  public format(entry: LogEntry): string {
    return JSON.stringify({
      timestamp: entry.timestamp,
      level: entry.level,
      message: entry.message,
      ...entry.metadata,
      ...(entry.error && { error: entry.error.message, stack: entry.error.stack }),
    });
  }
}
