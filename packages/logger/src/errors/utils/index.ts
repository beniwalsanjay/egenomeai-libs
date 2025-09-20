/**
 * @file Error Utils Index
 * 
 * Error utilities have been simplified and integrated into the base LoggableError class.
 * This index is kept for backward compatibility.
 */

// Re-export error creation functions for convenience
export {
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
} from '../base/loggable-error';