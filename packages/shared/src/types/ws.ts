/**
 * WebSocket Message Protocol
 * All messages between client and server use this format
 */

export type WSMessageType =
  // Chat messages
  | 'chat.send'
  | 'chat.delta'
  | 'chat.complete'
  | 'chat.error'
  // Tool calls
  | 'tool.start'
  | 'tool.progress'
  | 'tool.complete'
  | 'tool.error'
  // Agent execution tree
  | 'agent.tree.update'
  | 'agent.node.start'
  | 'agent.node.complete'
  | 'agent.node.error'
  // HIL (Human-in-the-loop)
  | 'hil.request'
  | 'hil.response'
  | 'hil.timeout'
  // Terminal
  | 'pty.input'
  | 'pty.output'
  | 'pty.resize'
  | 'pty.exit'
  // File tree
  | 'filetree.list'
  | 'filetree.expand'
  | 'filetree.collapse'
  | 'filetree.select'
  | 'filetree.upload'
  | 'filetree.watch'
  // Connection
  | 'ping'
  | 'pong'
  | 'error';

export interface WSMessage<T = unknown> {
  type: WSMessageType;
  payload: T;
  timestamp: number;
  id: string;
}

// Chat message payloads
export interface ChatSendPayload {
  sessionId: string;
  content: string;
}

export interface ChatDeltaPayload {
  sessionId: string;
  messageId: string;
  content: string;
}

export interface ChatCompletePayload {
  sessionId: string;
  messageId: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

// Tool call payloads
export interface ToolStartPayload {
  tool: string;
  callId: string;
  args: Record<string, unknown>;
}

export interface ToolProgressPayload {
  callId: string;
  status: 'running' | 'waiting';
  progress?: number;
  message?: string;
}

export interface ToolCompletePayload {
  callId: string;
  result: unknown;
  duration: number;
}

// Agent tree payloads
export interface AgentNode {
  id: string;
  parentId: string | null;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  startTime?: number;
  endTime?: number;
  error?: string;
  children: string[];
}

export interface AgentTreeUpdatePayload {
  sessionId: string;
  nodes: AgentNode[];
  rootId: string;
}

// HIL payloads
export interface HILRequestPayload {
  requestId: string;
  type: 'command' | 'file_edit' | 'api_call';
  title: string;
  description: string;
  details: string;
  timeoutSeconds: number;
}

export interface HILResponsePayload {
  requestId: string;
  approved: boolean;
  metadata?: Record<string, unknown>;
}

// Terminal payloads
export interface PTYInputPayload {
  sessionId: string;
  data: string;
}

export interface PTYOutputPayload {
  sessionId: string;
  data: string;
}

export interface PTYResizePayload {
  sessionId: string;
  cols: number;
  rows: number;
}
