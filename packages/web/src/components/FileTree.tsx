import { useEffect } from 'react';
import { useAppStore } from '../stores/appStore';

export default function FileTree() {
  const { chat, loadSessions, createSession, selectSession } = useAppStore();

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-default">
        <span className="text-sm font-medium text-secondary">Sessions</span>
        <button
          onClick={() => createSession()}
          className="text-xs bg-accent-primary hover:brightness-110 text-white px-2 py-1 rounded transition-all active:scale-95"
        >
          + New
        </button>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto p-2">
        {chat.sessions.length === 0 ? (
          <div className="text-center text-tertiary text-sm py-8">
            No sessions yet
          </div>
        ) : (
          <ul className="space-y-1">
            {chat.sessions.map((session) => (
              <li key={session.id}>
                <button
                  onClick={() => selectSession(session.id)}
                  className={`w-full text-left px-3 py-2 rounded text-sm truncate transition-colors ${
                    chat.currentSessionId === session.id
                      ? 'bg-elevated text-primary'
                      : 'text-secondary hover:bg-elevated/50'
                  }`}
                >
                  <div className="truncate">{session.title}</div>
                  <div className="text-xs text-tertiary mt-0.5">
                    {new Date(session.updatedAt).toLocaleDateString()}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Token usage footer */}
      <div className="p-3 border-t border-default">
        <div className="flex items-center justify-between text-xs text-tertiary mb-1">
          <span>Context Usage</span>
          <span>37%</span>
        </div>
        <div className="h-1.5 bg-elevated rounded-full overflow-hidden">
          <div
            className="h-full bg-accent-primary rounded-full"
            style={{ width: '37%' }}
          />
        </div>
        <div className="text-xs text-tertiary mt-1">74.9k / 200.0k tokens</div>
      </div>
    </div>
  );
}
