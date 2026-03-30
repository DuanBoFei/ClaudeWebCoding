import { useEffect, useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import FileTree from './FileTree';
import ChatArea from './ChatArea';
import AgentPanel from './AgentPanel';
import ConnectionStatus from './ConnectionStatus';
import HILModal from './HILModal';

export default function Layout() {
  const { connect, wsState, hil, approveHIL, rejectHIL } = useAppStore();

  const handleApprove = useCallback((id: string) => {
    approveHIL(id);
  }, [approveHIL]);

  const handleReject = useCallback((id: string, reason?: string) => {
    rejectHIL(id, reason);
  }, [rejectHIL]);

  useEffect(() => {
    connect();
    return () => {
      // Cleanup handled by store
    };
  }, [connect]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-primary">
      {/* Connection status banner */}
      {wsState.error && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-error/90 text-white px-4 py-2 text-sm text-center">
          {wsState.error}
          {wsState.reconnecting && ' — Reconnecting...'}
        </div>
      )}

      {/* Left sidebar — File Tree */}
      <aside className="w-60 flex-shrink-0 border-r border-default bg-panel">
        <FileTree />
      </aside>

      {/* Middle — Chat Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-primary">
        <ChatArea />
      </main>

      {/* Right sidebar — Agent Panel */}
      <aside className="w-80 flex-shrink-0 border-l border-default bg-panel">
        <AgentPanel />
      </aside>

      {/* Connection indicator */}
      <ConnectionStatus />

      {/* HIL Modal */}
      {hil.currentRequest && (
        <HILModal
          request={hil.currentRequest}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </div>
  );
}
