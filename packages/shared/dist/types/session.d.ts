/**
 * Session types for conversation management
 */
export interface Session {
    id: string;
    title: string;
    createdAt: number;
    updatedAt: number;
    messageCount: number;
    tokenUsage: number;
    model: string;
}
export interface Message {
    id: string;
    sessionId: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
    metadata?: {
        toolCalls?: ToolCallInfo[];
        hilRequest?: string;
        usage?: {
            inputTokens: number;
            outputTokens: number;
        };
    };
}
export interface ToolCallInfo {
    id: string;
    name: string;
    args: Record<string, unknown>;
    result?: unknown;
    status: 'pending' | 'running' | 'completed' | 'error';
    duration?: number;
    error?: string;
}
//# sourceMappingURL=session.d.ts.map