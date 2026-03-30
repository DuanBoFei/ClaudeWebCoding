/**
 * Result type for explicit error handling
 * Use this instead of throwing errors for expected failure cases
 */
export type Result<T, E = string> =
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Helper to create a success result
 */
export function ok<T>(data: T): Result<T, never> {
  return { success: true, data };
}

/**
 * Helper to create an error result
 */
export function err<E = string>(error: E): Result<never, E> {
  return { success: false, error };
}
