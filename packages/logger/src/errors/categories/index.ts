/**
 * @file Error Categories Index
 * 
 * This directory is kept for backward compatibility but specialized error categories
 * have been removed in favor of the simplified, flexible error system.
 * Use the base LoggableError class and helper functions instead.
 */

// Re-export the simplified error creation helpers for convenience
export {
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
} from '../base/loggable-error';