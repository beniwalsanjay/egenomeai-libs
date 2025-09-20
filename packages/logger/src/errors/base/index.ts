/**
 * @file Base Error Classes Index
 * 
 * Exports simplified error classes.
 */

export {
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
} from './loggable-error';