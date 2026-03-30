/**
 * HIL (Human-in-the-Loop) Types
 * Permission requests that require user confirmation
 */
export interface HILRequest {
    id: string;
    sessionId: string;
    type: 'command' | 'file_edit' | 'api_call' | 'file_delete' | 'shell_command';
    title: string;
    description: string;
    details: string;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    timeoutSeconds: number;
    requestedAt: number;
}
export interface HILResponse {
    requestId: string;
    approved: boolean;
    reason?: string;
    metadata?: Record<string, unknown>;
    respondedAt: number;
}
export type HILStatus = 'pending' | 'approved' | 'rejected' | 'timeout' | 'error';
export interface HILRequestWithStatus extends HILRequest {
    status: HILStatus;
    respondedAt?: number;
}
export declare const RISK_LEVEL_COLORS: Record<string, string>;
export declare const RISK_LEVEL_LABELS: Record<string, string>;
//# sourceMappingURL=hil.d.ts.map