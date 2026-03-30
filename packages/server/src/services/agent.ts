import type { WSMessage, AgentNode } from '@claude-web/shared';
import WebSocket from 'ws';

interface AgentStreamContext {
  ws: WebSocket;
  sessionId: string;
  messageId: string;
  nodes: Map<string, AgentNode>;
  rootId: string | null;
}

// Mock Agent for demonstration
// TODO: Replace with actual @anthropic-ai/claude-agent-sdk when available
class MockAgent {
  async run(options: {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    stream: boolean;
  }): Promise<AsyncIterable<
    | { type: 'content'; content: string }
    | { type: 'tool_use'; name: string; id: string; input?: Record<string, unknown> }
    | { type: 'tool_result'; id: string; result?: unknown }
  >> {
    const { messages } = options;
    const lastMessage = messages[messages.length - 1];

    return {
      async *[Symbol.asyncIterator]() {
        // Simulate streaming response
        const responses = [
          { type: 'content' as const, content: '我来帮你' },
          { type: 'content' as const, content: '处理这个任务。\n\n' },
          { type: 'tool_use' as const, name: 'read_file', id: 'tool-1', input: { path: './src/index.ts' } },
          { type: 'tool_result' as const, id: 'tool-1', result: { content: '// File content...' } },
          { type: 'content' as const, content: '我已经读取了文件。' },
          { type: 'content' as const, content: '这是一个测试响应。' },
        ];

        for (const chunk of responses) {
          // Simulate network delay
          await new Promise((resolve) => setTimeout(resolve, 300));
          yield chunk;
        }
      },
    };
  }
}

const agent = new MockAgent();

export async function streamChat(
  ws: WebSocket,
  sessionId: string,
  messageId: string,
  content: string,
  history: { role: string; content: string }[]
) {
  const context: AgentStreamContext = {
    ws,
    sessionId,
    messageId,
    nodes: new Map(),
    rootId: null,
  };

  try {
    // Send initial acknowledgment
    sendMessage(ws, {
      type: 'chat.delta',
      payload: {
        sessionId,
        messageId,
        content: '',
      },
      timestamp: Date.now(),
      id: generateId(),
    });

    // Stream from Agent SDK
    const stream = await agent.run({
      messages: [
        ...history.map((h) => ({
          role: h.role as 'user' | 'assistant',
          content: h.content,
        })),
        { role: 'user', content },
      ],
      stream: true,
    });

    let fullContent = '';

    for await (const chunk of stream) {
      if (chunk.type === 'content') {
        fullContent += chunk.content;
        sendMessage(ws, {
          type: 'chat.delta',
          payload: {
            sessionId,
            messageId,
            content: chunk.content,
          },
          timestamp: Date.now(),
          id: generateId(),
        });
      } else if (chunk.type === 'tool_use') {
        // Tool call started
        handleToolStart(context, chunk);
      } else if (chunk.type === 'tool_result') {
        // Tool call completed
        handleToolComplete(context, chunk);
      }
    }

    // Send completion
    sendMessage(ws, {
      type: 'chat.complete',
      payload: {
        sessionId,
        messageId,
        usage: {
          inputTokens: 0, // TODO: get from SDK
          outputTokens: 0,
        },
      },
      timestamp: Date.now(),
      id: generateId(),
    });

    return fullContent;
  } catch (error) {
    sendMessage(ws, {
      type: 'chat.error',
      payload: {
        sessionId,
        messageId,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      timestamp: Date.now(),
      id: generateId(),
    });
    throw error;
  }
}

function handleToolStart(context: AgentStreamContext, chunk: { name: string; id: string; input?: Record<string, unknown> }) {
  const nodeId = chunk.id;
  const node: AgentNode = {
    id: nodeId,
    parentId: context.rootId,
    name: chunk.name,
    status: 'running',
    startTime: Date.now(),
    children: [],
  };

  context.nodes.set(nodeId, node);

  if (context.rootId) {
    const root = context.nodes.get(context.rootId);
    if (root) {
      root.children.push(nodeId);
    }
  } else {
    context.rootId = nodeId;
  }

  // Send tree update
  sendTreeUpdate(context);

  // Send tool start
  sendMessage(context.ws, {
    type: 'tool.start',
    payload: {
      tool: chunk.name,
      callId: nodeId,
      args: chunk.input || {},
    },
    timestamp: Date.now(),
    id: generateId(),
  });
}

function handleToolComplete(context: AgentStreamContext, chunk: { id: string; result?: unknown }) {
  const node = context.nodes.get(chunk.id);
  if (node) {
    node.status = 'completed';
    node.endTime = Date.now();
  }

  sendTreeUpdate(context);

  sendMessage(context.ws, {
    type: 'tool.complete',
    payload: {
      callId: chunk.id,
      result: chunk.result,
      duration: node ? (node.endTime! - node.startTime!) : 0,
    },
    timestamp: Date.now(),
    id: generateId(),
  });
}

function sendTreeUpdate(context: AgentStreamContext) {
  sendMessage(context.ws, {
    type: 'agent.tree.update',
    payload: {
      sessionId: context.sessionId,
      nodes: Array.from(context.nodes.values()),
      rootId: context.rootId || '',
    },
    timestamp: Date.now(),
    id: generateId(),
  });
}

function sendMessage(ws: WebSocket, message: WSMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
