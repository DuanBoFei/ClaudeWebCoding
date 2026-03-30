import { useState, useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import MessageList from './MessageList';

export default function ChatArea() {
  const { chat, sendChatMessage, createSession } = useAppStore();
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim() || chat.isStreaming) return;

    if (!chat.currentSessionId) {
      createSession().then(() => {
        sendChatMessage(input);
        setInput('');
      });
    } else {
      sendChatMessage(input);
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-default">
        <h1 className="text-base font-medium text-primary">
          {chat.currentSessionId
            ? chat.sessions.find((s) => s.id === chat.currentSessionId)?.title || 'Session'
            : 'New Session'}
        </h1>
        <button
          onClick={() => createSession()}
          className="text-sm bg-accent-primary hover:brightness-110 text-white px-4 py-2 rounded transition-all active:scale-95"
        >
          + New Task
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4">
        {chat.messages.length === 0 && !chat.isStreaming ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="text-4xl mb-4">👋</div>
            <h2 className="text-lg font-medium text-primary mb-2">
              开始你的第一次对话
            </h2>
            <p className="text-sm text-secondary max-w-sm">
              发送消息开始与 Claude Code 对话。你可以提问、请求代码修改或启动任务。
            </p>
          </div>
        ) : (
          <MessageList
            messages={chat.messages}
            streamingContent={chat.streamingContent}
            isStreaming={chat.isStreaming}
          />
        )}
      </div>

      {/* Input area */}
      <div className="px-6 py-4 border-t border-default">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your next task or use / for commands..."
            className="w-full bg-elevated border border-default rounded-lg px-4 py-3 pr-12 text-sm text-primary placeholder:text-tertiary focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/30 resize-none transition-all"
            rows={3}
            disabled={chat.isStreaming}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || chat.isStreaming}
            className="absolute right-3 bottom-3 p-1.5 text-accent-primary hover:bg-accent-primary/10 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <SendIcon />
          </button>
        </div>
        <div className="flex items-center justify-between mt-2 text-xs text-tertiary">
          <span>Press Enter to send, Shift+Enter for new line</span>
          <span>{input.length} chars</span>
        </div>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"></line>
      <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
    </svg>
  );
}
