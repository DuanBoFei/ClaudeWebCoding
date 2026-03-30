import * as pty from 'node-pty';
import WebSocket from 'ws';

interface PTYSession {
  id: string;
  pty: pty.IPty;
  ws: WebSocket;
  cols: number;
  rows: number;
}

// Store active PTY sessions
const sessions = new Map<string, PTYSession>();

// Get shell based on platform
function getShell(): string {
  if (process.platform === 'win32') {
    // Try PowerShell first, fallback to cmd
    return process.env.POWER_SHELL || 'powershell.exe';
  }
  return process.env.SHELL || '/bin/bash';
}

// Create a new PTY session
export function createPTYS(
  id: string,
  ws: WebSocket,
  cols = 80,
  rows = 24
): string {
  // Close existing session if any
  if (sessions.has(id)) {
    closePTYS(id);
  }

  const shell = getShell();
  const cwd = process.cwd();

  // Create PTY process
  const ptyProcess = pty.spawn(shell, [], {
    name: 'xterm-color',
    cols,
    rows,
    cwd,
    env: process.env as { [key: string]: string | undefined },
  });

  // Store session
  const session: PTYSession = {
    id,
    pty: ptyProcess,
    ws,
    cols,
    rows,
  };
  sessions.set(id, session);

  // Handle PTY output -> WebSocket
  ptyProcess.onData((data) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'pty.output',
          payload: {
            sessionId: id,
            data,
          },
          timestamp: Date.now(),
          id: `pty-out-${Date.now()}`,
        })
      );
    }
  });

  // Handle PTY exit
  ptyProcess.onExit(({ exitCode, signal }) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'pty.exit',
          payload: {
            sessionId: id,
            exitCode,
            signal,
          },
          timestamp: Date.now(),
          id: `pty-exit-${Date.now()}`,
        })
      );
    }
    sessions.delete(id);
  });

  console.log(`PTY session created: ${id}, shell: ${shell}`);
  return id;
}

// Write input to PTY
export function writeToPTYS(id: string, data: string): boolean {
  const session = sessions.get(id);
  if (!session) {
    console.warn(`PTY session not found: ${id}`);
    return false;
  }

  try {
    session.pty.write(data);
    return true;
  } catch (error) {
    console.error(`Failed to write to PTY ${id}:`, error);
    return false;
  }
}

// Resize PTY
export function resizePTYS(id: string, cols: number, rows: number): boolean {
  const session = sessions.get(id);
  if (!session) {
    console.warn(`PTY session not found: ${id}`);
    return false;
  }

  try {
    session.pty.resize(cols, rows);
    session.cols = cols;
    session.rows = rows;
    return true;
  } catch (error) {
    console.error(`Failed to resize PTY ${id}:`, error);
    return false;
  }
}

// Close PTY session
export function closePTYS(id: string): boolean {
  const session = sessions.get(id);
  if (!session) {
    return false;
  }

  try {
    session.pty.kill();
    sessions.delete(id);
    console.log(`PTY session closed: ${id}`);
    return true;
  } catch (error) {
    console.error(`Failed to close PTY ${id}:`, error);
    return false;
  }
}

// Get session info
export function getPTYSInfo(id: string) {
  const session = sessions.get(id);
  if (!session) return null;

  return {
    id: session.id,
    cols: session.cols,
    rows: session.rows,
    pid: session.pty.pid,
  };
}

// List all sessions
export function listPTYSSessions(): string[] {
  return Array.from(sessions.keys());
}

// Close all sessions (cleanup)
export function closeAllPTYS(): void {
  for (const [id, session] of sessions) {
    try {
      session.pty.kill();
    } catch (error) {
      console.error(`Failed to close PTY ${id}:`, error);
    }
  }
  sessions.clear();
}

// Cleanup on process exit
process.on('exit', closeAllPTYS);
process.on('SIGINT', () => {
  closeAllPTYS();
  process.exit(0);
});
process.on('SIGTERM', () => {
  closeAllPTYS();
  process.exit(0);
});
