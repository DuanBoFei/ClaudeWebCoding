import { create } from 'zustand';
import type { Session, Message, WSMessage, AgentNode, HILRequestWithStatus, HILResponse, FileNode, FileTreeState } from '@claude-web/shared';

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

// File tree state
interface FileTreeStoreState {
  rootPath: string | null;
  nodes: FileNode[];
  selectedPath: string | null;
  expandedPaths: Set<string>;
  isDragging: boolean;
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

  // File tree
  fileTree: FileTreeStoreState;
  setRootPath: (path: string) => void;
  toggleFolder: (path: string) => void;
  selectFile: (path: string) => void;
  setDragging: (isDragging: boolean) => void;
  uploadFiles: (files: FileList, targetPath: string) => void;
  addFilesToTree: (nodes: FileNode[]) => void;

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

  // File tree
  fileTree: {
    rootPath: null,
    nodes: [],
    selectedPath: null,
    expandedPaths: new Set<string>(),
    isDragging: false,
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

  // File tree actions
  setRootPath: (path: string) => {
    set((state) => ({
      fileTree: {
        ...state.fileTree,
        rootPath: path,
        // Initialize with root node
        nodes: [{
          id: 'root',
          name: path.split('/').pop() || path.split('\\').pop() || 'workspace',
          path: path,
          type: 'directory',
          isExpanded: true,
          children: [],
        }],
        expandedPaths: new Set([path]),
      },
    }));

    // Request initial file list from server
    const { sendMessage } = get();
    sendMessage({
      type: 'filetree.list',
      payload: { path },
      timestamp: Date.now(),
      id: `ft-list-${Date.now()}`,
    });
  },

  toggleFolder: (path: string) => {
    const { fileTree, sendMessage } = get();
    const isExpanded = fileTree.expandedPaths.has(path);
    const newExpanded = new Set(fileTree.expandedPaths);

    if (isExpanded) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
      // Request children if not loaded
      sendMessage({
        type: 'filetree.expand',
        payload: { path },
        timestamp: Date.now(),
        id: `ft-expand-${Date.now()}`,
      });
    }

    set((state) => ({
      fileTree: {
        ...state.fileTree,
        expandedPaths: newExpanded,
        nodes: state.fileTree.nodes.map((node) =>
          node.path === path ? { ...node, isExpanded: !isExpanded } : node
        ),
      },
    }));
  },

  selectFile: (path: string) => {
    set((state) => ({
      fileTree: {
        ...state.fileTree,
        selectedPath: path,
      },
    }));
  },

  setDragging: (isDragging: boolean) => {
    set((state) => ({
      fileTree: {
        ...state.fileTree,
        isDragging,
      },
    }));
  },

  uploadFiles: (files: FileList, targetPath: string) => {
    const uploadedFiles: { name: string; path: string; size: number }[] = [];

    Array.from(files).forEach((file) => {
      uploadedFiles.push({
        name: file.name,
        path: `${targetPath}/${file.name}`,
        size: file.size,
      });
    });

    // Notify server about uploaded files
    const { sendMessage } = get();
    sendMessage({
      type: 'filetree.upload',
      payload: {
        targetPath,
        files: uploadedFiles,
      },
      timestamp: Date.now(),
      id: `ft-upload-${Date.now()}`,
    });

    // Optimistically add to local tree - convert to FileNodes
    const fileNodes: FileNode[] = uploadedFiles.map((file) => ({
      id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: file.name,
      path: file.path,
      type: 'file',
      size: file.size,
      modifiedAt: Date.now(),
    }));
    get().addFilesToTree(fileNodes);
  },

  addFilesToTree: (nodes: FileNode[]) => {
    set((state) => {
      // Helper to check if node exists
      const nodeExists = (path: string, nodeList: FileNode[]): boolean => {
        for (const node of nodeList) {
          if (node.path === path) return true;
          if (node.children && nodeExists(path, node.children)) return true;
        }
        return false;
      };

      // Helper to merge nodes recursively
      const mergeNodes = (existing: FileNode[], incoming: FileNode[]): FileNode[] => {
        const result = [...existing];

        for (const incomingNode of incoming) {
          const existingIndex = result.findIndex((n) => n.path === incomingNode.path);

          if (existingIndex === -1) {
            // Node doesn't exist, add it
            result.push(incomingNode);
          } else if (incomingNode.type === 'directory' && incomingNode.children) {
            // Directory exists, merge children recursively
            const existingNode = result[existingIndex];
            if (existingNode.type === 'directory') {
              result[existingIndex] = {
                ...existingNode,
                children: mergeNodes(existingNode.children || [], incomingNode.children),
              };
            }
          }
        }

        return result;
      };

      return {
        fileTree: {
          ...state.fileTree,
          nodes: mergeNodes(state.fileTree.nodes, nodes),
        },
      };
    });
  },

  // Global message handler
  handleWSMessage: (message: WSMessage) => {
    const { chat, agent, fileTree } = get();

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

      case 'filetree.list': {
        const payload = message.payload as { path: string; nodes: FileNode[] };
        set((state) => ({
          fileTree: {
            ...state.fileTree,
            nodes: payload.nodes,
          },
        }));
        break;
      }

      case 'filetree.expand': {
        const payload = message.payload as { path: string; nodes: FileNode[] };
        set((state) => ({
          fileTree: {
            ...state.fileTree,
            nodes: state.fileTree.nodes.map((node) =>
              node.path === payload.path
                ? { ...node, children: payload.nodes, isLoading: false }
                : node
            ),
          },
        }));
        break;
      }

      case 'filetree.watch': {
        const payload = message.payload as { path: string; changeType: string; node: FileNode };
        // Handle file system changes
        set((state) => {
          const newNodes = [...state.fileTree.nodes];
          const existingIndex = newNodes.findIndex((n) => n.path === payload.node.path);

          if (payload.changeType === 'deleted' && existingIndex !== -1) {
            newNodes.splice(existingIndex, 1);
          } else if (payload.changeType === 'created' && existingIndex === -1) {
            newNodes.push(payload.node);
          } else if (payload.changeType === 'modified' && existingIndex !== -1) {
            newNodes[existingIndex] = { ...newNodes[existingIndex], ...payload.node };
          }

          return {
            fileTree: {
              ...state.fileTree,
              nodes: newNodes,
            },
          };
        });
        break;
      }

      default:
        console.log('Unhandled WS message:', message.type);
    }
  },
}));
