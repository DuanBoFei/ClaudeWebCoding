import { create } from 'zustand';
import type { Session, Message, WSMessage, AgentNode, HILRequestWithStatus, HILResponse } from '@claude-web/shared';

// WebSocket connection state
interface WSState {
  connected: boolean;
  reconnecting: boolean;
  error: string | null;
}

// Chat state
interface ChatState {
  sessions: Session[];
  currentSessionId: string | null;
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
}

// Agent tree state
interface AgentState {
  nodes: Map<string, AgentNode>;
  rootId: string | null;
}

// HIL state
interface HILState {
  requests: HILRequestWithStatus[];
  currentRequest: HILRequestWithStatus | null;
}

// Combined app state
interface AppState {
  // WebSocket
  ws: WebSocket | null;
  wsState: WSState;
  connect: () => void;
  disconnect: () => void;
  sendMessage: (message: WSMessage) => void;

  // Chat
  chat: ChatState;
  loadSessions: () => Promise<void>;
  createSession: (title?: string) => Promise<void>;
  selectSession: (id: string) => Promise<void>;
  sendChatMessage: (content: string) => void;

  // Agent tree
  agent: AgentState;

  // HIL
  hil: HILState;
  approveHIL: (id: string) => void;
  rejectHIL: (id: string, reason?: string) => void;

  // Global handlers
  handleWSMessage: (message: WSMessage) => void;
}

const WS_URL = `ws://${window.location.host}/ws`;

export const useAppStore = create<AppState>((set, get) => ({
  // WebSocket
  ws: null,
  wsState: {
    connected: false,
    reconnecting: false,
    error: null,
  },

  connect: () => {
    const { ws } = get();
    if (ws?.readyState === WebSocket.OPEN) return;

    set({ wsState: { connected: false, reconnecting: true, error: null } });

    const newWs = new WebSocket(WS_URL);

    newWs.onopen = () => {
      set({ wsState: { connected: true, reconnecting: false, error: null } });
      console.log('WebSocket connected');
    };

    newWs.onclose = () => {
      set({ wsState: { connected: false, reconnecting: false, error: null } });
      // Auto reconnect after 3s
      setTimeout(() => get().connect(), 3000);
    };

    newWs.onerror = (error) => {
      set({ wsState: { connected: false, reconnecting: false, error: 'Connection failed' } });
      console.error('WebSocket error:', error);
    };

    newWs.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data);
        get().handleWSMessage(message);
      } catch (e) {
        console.error('Failed to parse message:', e);
      }
    };

    set({ ws: newWs });
  },

  disconnect: () => {
    const { ws } = get();
    if (ws) {
      ws.close();
      set({ ws: null, wsState: { connected: false, reconnecting: false, error: null } });
    }
  },

  sendMessage: (message: WSMessage) => {
    const { ws, wsState } = get();
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, message dropped:', message.type);
    }
  },

  // Chat
  chat: {
    sessions: [],
    currentSessionId: null,
    messages: [],
    isStreaming: false,
    streamingContent: '',
  },

  loadSessions: async () => {
    try {
      const res = await fetch('/api/sessions');
      const sessions = await res.json();
      set((state) => ({ chat: { ...state.chat, sessions } }));
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  },

  createSession: async (title = 'New Session') => {
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      const session = await res.json();
      set((state) => ({
        chat: {
          ...state.chat,
          sessions: [session, ...state.chat.sessions],
          currentSessionId: session.id,
          messages: [],
        },
      }));
    } catch (error) {
      console.error('Failed to create session:', error);
    }
  },

  selectSession: async (id: string) => {
    try {
      const res = await fetch(`/api/sessions/${id}`);
      const session = await res.json();
      set((state) => ({
        chat: {
          ...state.chat,
          currentSessionId: id,
          messages: session.messages || [],
        },
      }));
    } catch (error) {
      console.error('Failed to load session:', error);
    }
  },

  sendChatMessage: (content: string) => {
    const { chat, sendMessage } = get();
    if (!chat.currentSessionId) return;

    // Add optimistic user message
    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      sessionId: chat.currentSessionId,
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    set((state) => ({
      chat: {
        ...state.chat,
        messages: [...state.chat.messages, userMessage],
        isStreaming: true,
        streamingContent: '',
      },
    }));

    // Send to server
    sendMessage({
      type: 'chat.send',
      payload: {
        sessionId: chat.currentSessionId,
        content,
      },
      timestamp: Date.now(),
      id: `msg-${Date.now()}`,
    });
  },

  // Agent tree
  agent: {
    nodes: new Map(),
    rootId: null,
  },

  // HIL
  hil: {
    requests: [],
    currentRequest: null,
  },

  approveHIL: (id: string) => {
    const { sendMessage } = get();
    sendMessage({
      type: 'hil.response',
      payload: {
        requestId: id,
        approved: true,
        respondedAt: Date.now(),
      } as HILResponse,
      timestamp: Date.now(),
      id: `hil-${Date.now()}`,
    });

    set((state) => ({
      hil: {
        requests: state.hil.requests.map((r) =>
          r.id === id ? { ...r, status: 'approved', respondedAt: Date.now() } : r
        ),
        currentRequest: null,
      },
    }));
  },

  rejectHIL: (id: string, reason?: string) => {
    const { sendMessage } = get();
    sendMessage({
      type: 'hil.response',
      payload: {
        requestId: id,
        approved: false,
        reason,
        respondedAt: Date.now(),
      } as HILResponse,
      timestamp: Date.now(),
      id: `hil-${Date.now()}`,
    });

    set((state) => ({
      hil: {
        requests: state.hil.requests.map((r) =>
          r.id === id ? { ...r, status: 'rejected', respondedAt: Date.now() } : r
        ),
        currentRequest: null,
      },
    }));
  },

  // Global message handler
  handleWSMessage: (message: WSMessage) => {
    const { chat, agent } = get();

    switch (message.type) {
      case 'chat.delta': {
        set((state) => ({
          chat: {
            ...state.chat,
            streamingContent: state.chat.streamingContent + (message.payload as { content: string }).content,
          },
        }));
        break;
      }

      case 'chat.complete': {
        // Add completed assistant message
        const assistantMessage: Message = {
          id: `assistant-${Date.now()}`,
          sessionId: chat.currentSessionId || '',
          role: 'assistant',
          content: chat.streamingContent,
          timestamp: Date.now(),
        };

        set((state) => ({
          chat: {
            ...state.chat,
            messages: [...state.chat.messages, assistantMessage],
            isStreaming: false,
            streamingContent: '',
          },
        }));
        break;
      }

      case 'chat.error': {
        set((state) => ({
          chat: { ...state.chat, isStreaming: false },
          wsState: { ...state.wsState, error: (message.payload as { error: string }).error },
        }));
        break;
      }

      case 'agent.tree.update': {
        const payload = message.payload as { nodes: AgentNode[]; rootId: string };
        const newNodes = new Map(agent.nodes);
        payload.nodes.forEach((node) => newNodes.set(node.id, node));

        set({
          agent: {
            nodes: newNodes,
            rootId: payload.rootId,
          },
        });
        break;
      }

      case 'tool.start': {
        // Could add tool call info to current message
        break;
      }

      case 'tool.complete': {
        // Could update tool call result
        break;
      }

      case 'hil.request': {
        const payload = message.payload as {
          id: string;
          sessionId: string;
          type: string;
          title: string;
          description: string;
          details: string;
          riskLevel: 'low' | 'medium' | 'high' | 'critical';
          timeoutSeconds: number;
        };

        const newRequest: HILRequestWithStatus = {
          id: payload.id,
          sessionId: payload.sessionId,
          type: payload.type as 'command' | 'file_edit' | 'api_call' | 'file_delete' | 'shell_command',
          title: payload.title,
          description: payload.description,
          details: payload.details,
          riskLevel: payload.riskLevel,
          timeoutSeconds: payload.timeoutSeconds,
          requestedAt: Date.now(),
          status: 'pending',
        };

        set((state) => ({
          hil: {
            requests: [...state.hil.requests, newRequest],
            currentRequest: newRequest,
          },
        }));
        break;
      }

      case 'hil.timeout': {
        const payload = message.payload as { requestId: string };
        set((state) => ({
          hil: {
            requests: state.hil.requests.map((r) =>
              r.id === payload.requestId ? { ...r, status: 'timeout' } : r
            ),
            currentRequest: state.hil.currentRequest?.id === payload.requestId
              ? null
              : state.hil.currentRequest,
          },
        }));
        break;
      }

      default:
        console.log('Unhandled WS message:', message.type);
    }
  },
}));
