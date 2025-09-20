/**
 * @file Security Utilities
 * Utilities for handling Kafka security configuration
 */

import { readFileSync, existsSync } from 'fs';
import type { KafkaLogger } from '../types/kafka.types';

/**
 * Load certificate or key content
 * @param input - File path or direct content
 * @param logger - Logger instance
 * @returns Buffer or string content
 */
export function loadCertificateContent(
  input: string | Buffer | Array<string | Buffer>,
  logger?: KafkaLogger
): string | Buffer | Array<string | Buffer> | undefined {
  if (!input) {
    return undefined;
  }

  // If it's already a Buffer or array, return as-is
  if (Buffer.isBuffer(input) || Array.isArray(input)) {
    return input;
  }

  // If it's a string, check if it's a file path or content
  if (typeof input === 'string') {
    // Check if it looks like a file path
    if (input.includes('/') || input.includes('\\')) {
      try {
        if (existsSync(input)) {
          logger?.debug('Loading certificate/key from file', { path: input });
          return readFileSync(input);
        } else {
          logger?.warn('Certificate/key file not found, treating as content', { path: input });
          return input;
        }
      } catch (error) {
        logger?.warn('Failed to read certificate/key file, treating as content', { 
          path: input, 
          error: (error as Error).message 
        });
        return input;
      }
    }
    
    // Treat as direct content
    return input;
  }

  return input;
}

/**
 * Validate SASL configuration
 */
export function validateSaslConfig(sasl: {
  mechanism: string;
  username?: string;
  password?: string;
  oauthBearerProvider?: () => Promise<{ value: string; }>;
}): void {
  const validMechanisms = ['plain', 'scram-sha-256', 'scram-sha-512', 'oauthbearer'];
  
  if (!validMechanisms.includes(sasl.mechanism)) {
    throw new Error(`Invalid SASL mechanism: ${sasl.mechanism}. Valid values: ${validMechanisms.join(', ')}`);
  }

  if (sasl.mechanism === 'oauthbearer') {
    if (!sasl.oauthBearerProvider) {
      throw new Error('SASL OAUTHBEARER mechanism requires oauthBearerProvider function');
    }
  } else {
    if (!sasl.username || !sasl.password) {
      throw new Error(`SASL ${sasl.mechanism} mechanism requires username and password`);
    }
  }
}

/**
 * Validate SSL configuration
 */
export function validateSslConfig(ssl: {
  rejectUnauthorized?: boolean;
  ca?: string | Buffer | Array<string | Buffer>;
  cert?: string | Buffer | Array<string | Buffer>;
  key?: string | Buffer | Array<string | Buffer>;
  passphrase?: string;
  servername?: string;
  checkServerIdentity?: boolean;
}): void {
  // If cert is provided, key should also be provided (for client authentication)
  if (ssl.cert && !ssl.key) {
    throw new Error('SSL configuration: key is required when cert is provided');
  }

  if (ssl.key && !ssl.cert) {
    throw new Error('SSL configuration: cert is required when key is provided');
  }
}

/**
 * Parse boolean from environment variable
 */
export function parseBooleanEnv(value: string | undefined, defaultValue: boolean = false): boolean {
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true' || value === '1';
}

/**
 * Security configuration constants
 */
export const SECURITY_CONSTANTS = {
  DEFAULT_SSL_REJECT_UNAUTHORIZED: true,
  DEFAULT_SSL_CHECK_SERVER_IDENTITY: true,
  SASL_MECHANISMS: ['plain', 'scram-sha-256', 'scram-sha-512', 'oauthbearer'] as const,
  SSL_PROTOCOLS: ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'] as const,
} as const;
