import { useEffect, useRef, useCallback } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { useAppStore } from '../stores/appStore';

interface Props {
  sessionId: string;
}

export default function Terminal({ sessionId }: Props) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const { sendMessage } = useAppStore();

  // Initialize xterm.js
  useEffect(() => {
    if (!terminalRef.current) return;

    const term = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'JetBrains Mono, Fira Code, monospace',
      theme: {
        background: '#1a1825',
        foreground: '#e4e4e4',
        cursor: '#d97757',
        selectionBackground: '#d9775733',
        black: '#000000',
        red: '#ef4444',
        green: '#22c55e',
        yellow: '#f59e0b',
        blue: '#3b82f6',
        magenta: '#a855f7',
        cyan: '#06b6d4',
        white: '#e4e4e4',
        brightBlack: '#666666',
        brightRed: '#ff6b6b',
        brightGreen: '#51cf66',
        brightYellow: '#ffd43b',
        brightBlue: '#74c0fc',
        brightMagenta: '#da77f2',
        brightCyan: '#22d3ee',
        brightWhite: '#ffffff',
      },
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    term.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // Handle input
    term.onData((data) => {
      sendMessage({
        type: 'pty.input',
        payload: {
          sessionId,
          data,
        },
        timestamp: Date.now(),
        id: `pty-in-${Date.now()}`,
      });
    });

    // Handle resize
    const handleResize = () => {
      fitAddon.fit();
      const { cols, rows } = term;
      sendMessage({
        type: 'pty.resize',
        payload: {
          sessionId,
          cols,
          rows,
        },
        timestamp: Date.now(),
        id: `pty-resize-${Date.now()}`,
      });
    };

    window.addEventListener('resize', handleResize);

    // Initial resize
    setTimeout(handleResize, 100);

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
      xtermRef.current = null;
      fitAddonRef.current = null;
    };
  }, [sessionId, sendMessage]);

  // Handle incoming PTY output
  useEffect(() => {
    const { ws, handleWSMessage: originalHandler } = useAppStore.getState();

    const ptyHandler = (message: { type: string; payload: unknown }) => {
      if (message.type === 'pty.output') {
        const payload = message.payload as { sessionId: string; data: string };
        if (payload.sessionId === sessionId) {
          xtermRef.current?.write(payload.data);
        }
      } else if (message.type === 'pty.exit') {
        const payload = message.payload as { sessionId: string; exitCode: number };
        if (payload.sessionId === sessionId) {
          xtermRef.current?.writeln(`\r\n\x1b[31mProcess exited with code ${payload.exitCode}\x1b[0m`);
        }
      }
      // Call original handler for other messages
      originalHandler(message as never);
    };

    // Override the handler temporarily
    useAppStore.setState({
      handleWSMessage: ptyHandler as never,
    });

    return () => {
      useAppStore.setState({
        handleWSMessage: originalHandler,
      });
    };
  }, [sessionId]);

  // Focus terminal on click
  const handleClick = useCallback(() => {
    xtermRef.current?.focus();
  }, []);

  return (
    <div
      ref={terminalRef}
      onClick={handleClick}
      className="w-full h-full bg-panel overflow-hidden"
      style={{
        padding: '8px',
      }}
    />
  );
}
