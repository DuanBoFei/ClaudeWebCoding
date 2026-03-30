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
            className="w-full bg-elevated border border-default rounded-lg px-4 py-3 pr-12 text-sm text-white placeholder:text-tertiary focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/30 resize-none transition-all"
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
          <TokenDisplay />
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

function TokenDisplay() {
  const { chat } = useAppStore();
  const { tokenUsage, messages } = chat;

  // Calculate context window usage (approximate)
  const contextWindow = 200000; // Claude's context window
  const estimatedContextUsed = messages.reduce((acc, msg) => {
    return acc + Math.ceil(msg.content.length / 4); // Rough estimate: 4 chars ≈ 1 token
  }, 0);
  const contextPercentage = Math.min((estimatedContextUsed / contextWindow) * 100, 100);

  return (
    <div className="flex items-center gap-4">
      {/* Token Usage */}
      <div className="flex items-center gap-2" title="Input / Output tokens for last response">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-tertiary">
          <circle cx="12" cy="12" r="10"></circle>
          <path d="M12 6v6l4 2"></path>
        </svg>
        <span>
          {tokenUsage.totalTokens > 0 ? (
            <>
              <span className="text-accent-primary">{tokenUsage.inputTokens.toLocaleString()}</span>
              <span className="mx-1">/</span>
              <span className="text-success">{tokenUsage.outputTokens.toLocaleString()}</span>
            </>
          ) : (
            <span className="text-tertiary">-- / --</span>
          )}
        </span>
      </div>

      {/* Context Window */}
      <div className="flex items-center gap-2" title="Estimated context window usage">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-tertiary">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="3" y1="9" x2="21" y2="9"></line>
        </svg>
        <div className="flex items-center gap-1.5">
          <div className="w-16 h-1.5 bg-elevated rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                contextPercentage > 80 ? 'bg-error' : contextPercentage > 50 ? 'bg-warning' : 'bg-success'
              }`}
              style={{ width: `${contextPercentage}%` }}
            />
          </div>
          <span className="text-tertiary min-w-[3rem] text-right">
            {contextPercentage.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
