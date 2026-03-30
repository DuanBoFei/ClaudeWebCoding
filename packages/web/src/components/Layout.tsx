import { useEffect, useCallback, useState } from 'react';
import { useAppStore } from '../stores/appStore';
import FileTree from './FileTree';
import ChatArea from './ChatArea';
import AgentPanel from './AgentPanel';
import ConnectionStatus from './ConnectionStatus';
import HILModal from './HILModal';
import FilePreview from './FilePreview';

export default function Layout() {
  const { connect, wsState, hil, filePreview, approveHIL, rejectHIL } = useAppStore();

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

  // Prevent browser from opening files when dragged over the page
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };
    const handleDrop = (e: DragEvent) => {
      // Only allow drops in the file tree area
      const target = e.target as HTMLElement;
      const isInFileTree = target.closest('[data-drop-zone="filetree"]');
      if (!isInFileTree) {
        e.preventDefault();
      }
    };

    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);

    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('drop', handleDrop);
    };
  }, []);

  // Mobile check
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1280);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1280);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (isMobile) {
    return (
      <div className="flex items-center justify-center h-screen w-full bg-primary p-6 text-center">
        <div>
          <div className="text-4xl mb-4">💻</div>
          <h1 className="text-lg font-medium text-primary mb-2">Desktop Only</h1>
          <p className="text-sm text-secondary max-w-xs">
            ClaudeWebCoding is optimized for desktop browsers. Please use a screen wider than 1280px.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full min-w-[1280px] overflow-hidden bg-primary">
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

      {/* File Preview Overlay */}
      {filePreview.tabs.length > 0 && <FilePreview />}

      {/* Middle — Chat Area */}
      <main className="flex-1 flex flex-col min-w-0 relative" style={{ backgroundColor: '#13111C' }}>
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
