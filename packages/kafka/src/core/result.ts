/**
 * @file Result Pattern Implementation
 * Functional error handling for Kafka operations
 */

/**
 * Result type representing either success (Ok) or failure (Err)
 */
export type Result<T, E = Error> = Ok<T> | Err<E>;

/**
 * Success result containing a value
 */
export class Ok<T> {
  readonly ok = true as const;

  constructor(public readonly value: T) {}

  isOk(): this is Ok<T> {
    return true;
  }

  isErr(): this is never {
    return false;
  }

  /**
   * Map the value if Ok, otherwise return Err unchanged
   */
  map<U>(fn: (value: T) => U): Result<U, never> {
    return new Ok(fn(this.value));
  }

  /**
   * FlatMap the value if Ok, otherwise return Err unchanged
   */
  flatMap<U, F>(fn: (value: T) => Result<U, F>): Result<U, F> {
    return fn(this.value);
  }

  /**
   * Return the value if Ok, otherwise return the default
   */
  unwrapOr<U>(_defaultValue: U): T {
    return this.value;
  }

  /**
   * Return the value if Ok, otherwise throw an error
   */
  unwrap(): T {
    return this.value;
  }
}

/**
 * Error result containing an error
 */
export class Err<E = Error> {
  readonly ok = false as const;

  constructor(public readonly error: E) {}

  isOk(): this is never {
    return false;
  }

  isErr(): this is Err<E> {
    return true;
  }

  /**
   * Map does nothing for Err, returns itself
   */
  map<U>(_fn: (value: never) => U): Result<U, E> {
    return this as unknown as Result<U, E>;
  }

  /**
   * FlatMap does nothing for Err, returns itself
   */
  flatMap<U, F>(_fn: (value: never) => Result<U, F>): Result<U, E> {
    return this as unknown as Result<U, E>;
  }

  /**
   * Return the default value for Err
   */
  unwrapOr<U>(defaultValue: U): U {
    return defaultValue;
  }

  /**
   * Throw the error for Err
   */
  unwrap(): never {
    if (this.error instanceof Error) {
      throw this.error;
    }
    throw new Error(String(this.error));
  }
}

/**
 * Utility functions for working with Results
 */
export class ResultUtils {
  /**
   * Wrap a function call in a Result, catching any thrown errors
   */
  static wrap<T>(fn: () => T): Result<T, Error> {
    try {
      const result = fn();
      return new Ok(result);
    } catch (error) {
      return new Err(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Wrap an async function call in a Result, catching any thrown errors
   */
  static async wrapAsync<T>(fn: () => Promise<T>): Promise<Result<T, Error>> {
    try {
      const result = await fn();
      return new Ok(result);
    } catch (error) {
      return new Err(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Combine multiple Results into a single Result containing an array
   * If any Result is Err, return the first Err
   */
  static combine<T, E>(results: Result<T, E>[]): Result<T[], E> {
    const values: T[] = [];
    for (const result of results) {
      if (result.isErr()) {
        return result as unknown as Result<T[], E>;
      }
      values.push(result.value);
    }
    return new Ok(values);
  }

  /**
   * Map over an array of values, applying an async function that returns a Result
   * Returns early on first error
   */
  static async mapAsync<T, U, E>(
    values: T[],
    fn: (value: T) => Promise<Result<U, E>>
  ): Promise<Result<U[], E>> {
    const results: U[] = [];
    for (const value of values) {
      const result = await fn(value);
      if (result.isErr()) {
        return result as unknown as Result<U[], E>;
      }
      results.push(result.value);
    }
    return new Ok(results);
  }

  /**
   * Filter an array of Results, keeping only Ok values
   */
  static filterOk<T, E>(results: Result<T, E>[]): T[] {
    return results.filter((result): result is Ok<T> => result.isOk()).map(result => result.value);
  }

  /**
   * Filter an array of Results, keeping only Err values
   */
  static filterErr<T, E>(results: Result<T, E>[]): E[] {
    return results.filter((result): result is Err<E> => result.isErr()).map(result => result.error);
  }

  /**
   * Check if all Results are Ok
   */
  static allOk<T, E>(results: Result<T, E>[]): results is Ok<T>[] {
    return results.every(result => result.isOk());
  }

  /**
   * Check if any Results are Err
   */
  static anyErr<T, E>(results: Result<T, E>[]): boolean {
    return results.some(result => result.isErr());
  }

  /**
   * Convert a nullable value to a Result
   */
  static fromNullable<T>(value: T | null | undefined, error: Error): Result<T, Error> {
    return value != null ? new Ok(value) : new Err(error);
  }

  /**
   * Convert a Promise that might reject to a Result
   */
  static async fromPromise<T>(promise: Promise<T>): Promise<Result<T, Error>> {
    try {
      const value = await promise;
      return new Ok(value);
    } catch (error) {
      return new Err(error instanceof Error ? error : new Error(String(error)));
    }
  }
}

/**
 * Type guard to check if a Result is Ok
 */
export function isOk<T, E>(result: Result<T, E>): result is Ok<T> {
  return result.isOk();
}

/**
 * Type guard to check if a Result is Err
 */
export function isErr<T, E>(result: Result<T, E>): result is Err<E> {
  return result.isErr();
}

/**
 * Helper to create Ok results
 */
export function ok<T>(value: T): Ok<T> {
  return new Ok(value);
}

/**
 * Helper to create Err results
 */
export function err<E>(error: E): Err<E> {
  return new Err(error);
}
