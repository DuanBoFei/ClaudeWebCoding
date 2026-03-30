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
  details: string; // Code block or formatted details
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  timeoutSeconds: number;
  requestedAt: number;
}

export interface HILResponse {
  requestId: string;
  approved: boolean;
  reason?: string; // If rejected
  metadata?: Record<string, unknown>;
  respondedAt: number;
}

export type HILStatus = 'pending' | 'approved' | 'rejected' | 'timeout' | 'error';

export interface HILRequestWithStatus extends HILRequest {
  status: HILStatus;
  respondedAt?: number;
}

// Risk level colors for UI
export const RISK_LEVEL_COLORS: Record<string, string> = {
  low: '#22c55e',      // green
  medium: '#f59e0b',   // amber
  high: '#ef4444',     // red
  critical: '#dc2626', // dark red
};

// Risk level labels
export const RISK_LEVEL_LABELS: Record<string, string> = {
  low: '低风险',
  medium: '中风险',
  high: '高风险',
  critical: '严重风险',
};
