/**
 * Result type for explicit error handling
 * Use this instead of throwing errors for expected failure cases
 */
export type Result<T, E = string> = {
    success: true;
    data: T;
} | {
    success: false;
    error: E;
};
/**
 * Helper to create a success result
 */
export declare function ok<T>(data: T): Result<T, never>;
/**
 * Helper to create an error result
 */
export declare function err<E = string>(error: E): Result<never, E>;
//# sourceMappingURL=result.d.ts.map