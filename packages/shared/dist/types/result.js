/**
 * Helper to create a success result
 */
export function ok(data) {
    return { success: true, data };
}
/**
 * Helper to create an error result
 */
export function err(error) {
    return { success: false, error };
}
//# sourceMappingURL=result.js.map