import { create } from 'zustand';
import type { Session, Message, WSMessage, AgentNode, HILRequestWithStatus, HILResponse, FileNode, FileTreeState, FilePreviewFile, SupportedLanguage } from '@claude-web/shared';
import { getLanguageFromFilename } from '@claude-web/shared';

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
  tokenUsage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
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

// File preview state - multi-tab
interface FilePreviewStoreState {
  isOpen: boolean;
  tabs: { id: string; file: FilePreviewFile; isDirty?: boolean }[];
  activeTabId: string | null;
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
  initWorkspaceWithContent: (name: string, children: FileNode[]) => void;
  toggleFolder: (path: string) => void;
  selectFile: (path: string) => void;
  setDragging: (isDragging: boolean) => void;
  uploadFiles: (files: FileList, targetPath: string) => void;
  addFilesToTree: (nodes: FileNode[]) => void;

  // File preview - multi-tab
  filePreview: FilePreviewStoreState;
  openFilePreview: (filePath: string, fileName: string) => void;
  closeFilePreview: (tabId?: string) => void;
  closeAllFilePreviews: () => void;
  toggleFilePreview: () => void;
  selectTab: (tabId: string) => void;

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
    tokenUsage: {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    },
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

  initWorkspaceWithContent: (name: string, children: FileNode[]) => {
    const path = `/${name}`;
    set({
      fileTree: {
        rootPath: path,
        nodes: [{
          id: `root-${Date.now()}`,
          name: name,
          path: path,
          type: 'directory',
          children,
          isExpanded: true,
        }],
        selectedPath: null,
        expandedPaths: new Set([path]),
        isDragging: false,
      },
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

  // File preview - multi-tab
  filePreview: {
    isOpen: false,
    tabs: [],
    activeTabId: null,
  },

  openFilePreview: (filePath: string, fileName: string) => {
    const { filePreview } = get();

    // Check if file already open in a tab
    const existingTab = filePreview.tabs.find(tab => tab.file.path === filePath);
    if (existingTab) {
      // Just switch to that tab
      set({
        filePreview: {
          ...filePreview,
          isOpen: true,
          activeTabId: existingTab.id,
        }
      });
      return;
    }

    // Generate mock content based on file type
    const language = getLanguageFromFilename(fileName);
    let content = '';

    // Mock content for different file types
    const mockContents: Record<string, string> = {
      javascript: `// ${fileName}\n// Generated preview content\n\nimport { useState, useEffect } from 'react';\n\nexport default function Component() {\n  const [data, setData] = useState(null);\n\n  useEffect(() => {\n    // Fetch data\n    fetchData().then(setData);\n  }, []);\n\n  return (\n    <div className=\"container\">\n      <h1>Hello World</h1>\n      {data && <pre>{JSON.stringify(data, null, 2)}</pre>}\n    </div>\n  );\n}`,
      typescript: `// ${fileName}\n// Generated preview content\n\nimport type { FC } from 'react';\n\ninterface Props {\n  title: string;\n  count?: number;\n}\n\nexport const Component: FC<Props> = ({ title, count = 0 }) => {\n  return (\n    <div className=\"p-4\">\n      <h1>{title}</h1>\n      <p>Count: {count}</p>\n    </div>\n  );\n};`,
      vue: `<template>\n  <div class=\"component\">\n    <h1>{{ title }}</h1>\n    <button @click=\"increment\">\n      Count: {{ count }}\n    </button>\n  </div>\n</template>\n\n<script setup>\nimport { ref } from 'vue';\n\nconst title = '${fileName}';\nconst count = ref(0);\n\nconst increment = () => {\n  count.value++;\n};\n</script>\n\n<style scoped>\n.component {\n  padding: 1rem;\n}\n</style>`,
      markdown: `# ${fileName}\n\n## Introduction\n\nThis is a sample markdown file.\n\n## Features\n\n- Feature 1\n- Feature 2\n- Feature 3\n\n\`\`\`typescript\nconst example = 'code block';\nconsole.log(example);\n\`\`\`\n\n## Links\n\n[Link to documentation](https://example.com)`,
      json: `{\n  "name": "${fileName.replace('.json', '')}",\n  "version": "1.0.0",\n  "description": "Sample configuration",\n  "scripts": {\n    "dev": "vite",\n    "build": "tsc && vite build",\n    "preview": "vite preview"\n  },\n  "dependencies": {\n    "react": "^18.2.0",\n    "vue": "^3.3.0"\n  }\n}`,
      html: `<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>${fileName}</title>\n  <link rel=\"stylesheet\" href=\"./styles.css\">\n</head>\n<body>\n  <div id=\"app\">\n    <h1>Hello World</h1>\n    <p>Welcome to ${fileName}</p>\n  </div>\n  <script src=\"./app.js\"><\/script>\n</body>\n</html>`,
      css: `/* ${fileName} */\n\n:root {\n  --primary-color: #d97757;\n  --bg-color: #13111C;\n  --text-color: #ffffff;\n}\n\n.container {\n  max-width: 1200px;\n  margin: 0 auto;\n  padding: 2rem;\n}\n\n.btn {\n  background: var(--primary-color);\n  color: white;\n  padding: 0.5rem 1rem;\n  border-radius: 4px;\n  transition: opacity 0.2s;\n}\n\n.btn:hover {\n  opacity: 0.9;\n}`,
      python: `# ${fileName}\n# Generated preview content\n\ndef main():\n    \"\"\"Main function.\"\"\"\n    data = [1, 2, 3, 4, 5]\n    \n    # Process data\n    result = [x * 2 for x in data if x > 2]\n    \n    print(f\"Result: {result}\")\n    return result\n\nif __name__ == \"__main__\":\n    main()`,
    };

    content = mockContents[language] || `// ${fileName}\n// Preview content not available for this file type\n\nThis is a sample file preview.\n\nFile path: ${filePath}\nFile name: ${fileName}\nLanguage: ${language}`;

    const newFile: FilePreviewFile = {
      id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: fileName,
      path: filePath,
      content,
      language,
      size: content.length,
      modifiedAt: Date.now(),
    };

    const newTab = {
      id: `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      file: newFile,
      isDirty: false,
    };

    set({
      filePreview: {
        isOpen: true,
        tabs: [...filePreview.tabs, newTab],
        activeTabId: newTab.id,
      },
    });
  },

  closeFilePreview: (tabId?: string) => {
    const { filePreview } = get();

    if (!tabId) {
      // Close current active tab
      tabId = filePreview.activeTabId || undefined;
    }

    if (!tabId) return;

    const tabIndex = filePreview.tabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) return;

    const newTabs = filePreview.tabs.filter(t => t.id !== tabId);

    // Determine new active tab
    let newActiveId = filePreview.activeTabId;
    if (filePreview.activeTabId === tabId) {
      // Closed the active tab, switch to neighbor
      if (newTabs.length === 0) {
        newActiveId = null;
      } else if (tabIndex < newTabs.length) {
        newActiveId = newTabs[tabIndex].id;
      } else {
        newActiveId = newTabs[newTabs.length - 1].id;
      }
    }

    set({
      filePreview: {
        ...filePreview,
        tabs: newTabs,
        activeTabId: newActiveId,
        isOpen: newTabs.length > 0,
      },
    });
  },

  closeAllFilePreviews: () => {
    set({
      filePreview: {
        isOpen: false,
        tabs: [],
        activeTabId: null,
      },
    });
  },

  selectTab: (tabId: string) => {
    const { filePreview } = get();
    if (filePreview.tabs.find(t => t.id === tabId)) {
      set({
        filePreview: {
          ...filePreview,
          activeTabId: tabId,
          isOpen: true,
        },
      });
    }
  },

  toggleFilePreview: () => {
    set((state) => ({
      filePreview: {
        ...state.filePreview,
        isOpen: !state.filePreview.isOpen,
      },
    }));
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
