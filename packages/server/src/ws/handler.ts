import WebSocket from 'ws';
import type { WSMessage, ChatSendPayload, HILResponsePayload } from '@claude-web/shared';
import { streamChat } from '../services/agent.js';
import { getSession, saveMessage } from '../services/session.js';
import { createPTYS, writeToPTYS, resizePTYS, closePTYS } from '../services/pty.js';

interface ClientState {
  sessionId: string | null;
  currentStream: AbortController | null;
}

const clients = new Map<WebSocket, ClientState>();

export function handleConnection(ws: WebSocket) {
  const state: ClientState = {
    sessionId: null,
    currentStream: null,
  };
  clients.set(ws, state);

  // Create PTY session for this connection
  const ptySessionId = `pty-${Date.now()}`;
  createPTYS(ptySessionId, ws, 80, 24);
  console.log(`WebSocket connected, PTY session: ${ptySessionId}`);

  ws.on('message', async (data) => {
    try {
      const message: WSMessage = JSON.parse(data.toString());
      await handleMessage(ws, state, message);
    } catch (error) {
      sendError(ws, 'Invalid message format');
    }
  });

  ws.on('close', () => {
    // Abort any ongoing stream
    if (state.currentStream) {
      state.currentStream.abort();
    }
    // Close PTY session
    closePTYS(ptySessionId);
    clients.delete(ws);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    clients.delete(ws);
  });

  // Send welcome/ping
  sendMessage(ws, {
    type: 'pong',
    payload: {},
    timestamp: Date.now(),
    id: generateId(),
  });
}

async function handleMessage(ws: WebSocket, state: ClientState, message: WSMessage) {
  switch (message.type) {
    case 'chat.send': {
      const payload = message.payload as ChatSendPayload;
      state.sessionId = payload.sessionId;

      // Save user message
      await saveMessage(payload.sessionId, 'user', payload.content);

      // Get history
      const sessionResult = await getSession(payload.sessionId);
      if (!sessionResult.success) {
        sendError(ws, sessionResult.error);
        return;
      }

      const history = sessionResult.data.messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Create assistant message placeholder
      const assistantMessage = await saveMessage(payload.sessionId, 'assistant', '');
      if (!assistantMessage.success) {
        sendError(ws, assistantMessage.error);
        return;
      }

      // Stream response
      state.currentStream = new AbortController();
      try {
        const fullContent = await streamChat(
          ws,
          payload.sessionId,
          assistantMessage.data.id,
          payload.content,
          history
        );

        // Update assistant message with full content
        // TODO: update message content in database
      } catch (error) {
        console.error('Stream error:', error);
      } finally {
        state.currentStream = null;
      }
      break;
    }

    case 'hil.response': {
      const payload = message.payload as HILResponsePayload;
      // Handle HIL response
      // TODO: implement HIL handling
      break;
    }

    case 'ping': {
      sendMessage(ws, {
        type: 'pong',
        payload: {},
        timestamp: Date.now(),
        id: generateId(),
      });
      break;
    }

    // PTY terminal messages
    case 'pty.input': {
      const payload = message.payload as { sessionId: string; data: string };
      writeToPTYS(payload.sessionId, payload.data);
      break;
    }

    case 'pty.resize': {
      const payload = message.payload as { sessionId: string; cols: number; rows: number };
      resizePTYS(payload.sessionId, payload.cols, payload.rows);
      break;
    }

    default:
      console.log('Unhandled message type:', message.type);
  }
}

function sendMessage(ws: WebSocket, message: WSMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function sendError(ws: WebSocket, error: string) {
  sendMessage(ws, {
    type: 'error',
    payload: { error },
    timestamp: Date.now(),
    id: generateId(),
  });
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
