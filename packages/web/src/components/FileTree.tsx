import { useState, useCallback, useRef } from 'react';
import { useAppStore } from '../stores/appStore';
import type { FileNode } from '@claude-web/shared';

// File icon component
function FileIcon({ type, isExpanded }: { type: 'file' | 'directory'; isExpanded?: boolean }) {
  if (type === 'directory') {
    return isExpanded ? (
      <svg className="w-4 h-4 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4 text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

// Chevron icon for expand/collapse
function ChevronIcon({ isExpanded }: { isExpanded: boolean }) {
  return (
    <svg
      className={`w-3 h-3 text-tertiary transition-transform ${isExpanded ? 'rotate-90' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );
}

// File tree node component
function FileTreeNode({
  node,
  level = 0,
  expandedPaths,
  selectedPath,
  onToggle,
  onSelect,
  onOpenFile,
}: {
  node: FileNode;
  level?: number;
  expandedPaths: Set<string>;
  selectedPath: string | null;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
  onOpenFile?: (path: string, name: string) => void;
}) {
  const isExpanded = expandedPaths.has(node.path);
  const isSelected = selectedPath === node.path;
  const hasChildren = node.children && node.children.length > 0;

  // Check if file is previewable
  const isPreviewable = node.type === 'file' &&
    /\.(js|ts|jsx|tsx|vue|html|css|scss|json|md|py|rs|go|java|cpp|c|h|hpp|sql|yml|yaml|toml|sh|bash|txt)$/i.test(node.name);

  return (
    <div>
      <button
        onClick={() => {
          if (node.type === 'directory') {
            onToggle(node.path);
            onSelect(node.path);
          } else if (isPreviewable && onOpenFile) {
            onOpenFile(node.path, node.name);
          } else {
            onSelect(node.path);
          }
        }}
        className={`w-full flex items-center gap-1 px-2 py-1 text-sm transition-colors cursor-pointer ${
          isSelected ? 'bg-accent-primary/20 text-primary' : 'text-secondary hover:bg-elevated/50'
        } ${isPreviewable ? 'hover:text-accent-primary' : ''}`}
        style={{ paddingLeft: `${8 + level * 12}px` }}
        title={isPreviewable ? `Click to preview ${node.name}` : node.name}
      >
        {node.type === 'directory' && (
          <span className="flex-shrink-0" onClick={(e) => { e.stopPropagation(); onToggle(node.path); }}>
            <ChevronIcon isExpanded={isExpanded} />
          </span>
        )}
        {node.type === 'file' && <span className="w-3 flex-shrink-0" />}
        <FileIcon type={node.type} isExpanded={isExpanded} />
        <span className="truncate">{node.name}</span>
        {isPreviewable && (
          <svg className="w-3 h-3 ml-auto text-tertiary opacity-0 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        )}
      </button>

      {node.type === 'directory' && isExpanded && hasChildren && (
        <div>
          {node.children!.map((child) => (
            <FileTreeNode
              key={child.path}
              node={child}
              level={level + 1}
              expandedPaths={expandedPaths}
              selectedPath={selectedPath}
              onToggle={onToggle}
              onSelect={onSelect}
              onOpenFile={onOpenFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Workspace section component
function WorkspaceSection() {
  const { fileTree, setRootPath, toggleFolder, selectFile, setDragging, uploadFiles, addFilesToTree, openFilePreview, initWorkspaceWithContent } = useAppStore();
  const [isExpanded, setIsExpanded] = useState(true);
  const [isDropLoading, setIsDropLoading] = useState(false);
  const [dropFeedback, setDropFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  }, [setDragging]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  }, [setDragging]);

  // Recursively read directory entries
  const readDirectoryEntry = useCallback((entry: FileSystemDirectoryEntry): Promise<FileNode[]> => {
    return new Promise((resolve) => {
      const reader = entry.createReader();
      const nodes: FileNode[] = [];

      const readEntries = () => {
        reader.readEntries((entries) => {
          if (entries.length === 0) {
            resolve(nodes);
            return;
          }

          const promises = entries.map((childEntry) => {
            if (childEntry.isFile) {
              return new Promise<FileNode>((resolve) => {
                (childEntry as FileSystemFileEntry).file((file) => {
                  resolve({
                    id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    name: childEntry.name,
                    path: `${entry.fullPath}/${childEntry.name}`,
                    type: 'file',
                    size: file.size,
                    modifiedAt: file.lastModified,
                  });
                });
              });
            } else {
              return readDirectoryEntry(childEntry as FileSystemDirectoryEntry).then((children): FileNode => ({
                id: `dir-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                name: childEntry.name,
                path: `${entry.fullPath}/${childEntry.name}`,
                type: 'directory',
                children,
                isExpanded: false,
              }));
            }
          });

          Promise.all(promises).then((childNodes) => {
            nodes.push(...childNodes);
            readEntries(); // Continue reading if there are more entries
          });
        });
      };

      readEntries();
    });
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);

    const items = e.dataTransfer.items;
    if (!items || items.length === 0) return;

    // Start loading state
    setIsDropLoading(true);

    try {
      const isFirstDrop = !fileTree.rootPath;
      let rootPath = fileTree.rootPath;

      // If no workspace opened, check if dropping a single folder
      if (isFirstDrop && items.length === 1) {
        const firstItem = items[0].webkitGetAsEntry();
        if (firstItem?.isDirectory) {
          // Dropping a single folder - use it as the root workspace with content
          const children = await readDirectoryEntry(firstItem as FileSystemDirectoryEntry);
          initWorkspaceWithContent(firstItem.name, children || []);

          const fileCount = children.filter(n => n.type === 'file').length;
          const folderCount = children.filter(n => n.type === 'directory').length;
          setDropFeedback(`Added ${fileCount} file${fileCount !== 1 ? 's' : ''}, ${folderCount} folder${folderCount !== 1 ? 's' : ''}`);
          setTimeout(() => setDropFeedback(null), 3000);
          setIsDropLoading(false);
          return;
        }
      }

      // If no workspace opened and dropping files/multiple items
      if (isFirstDrop && items.length > 0) {
        const firstItem = items[0].webkitGetAsEntry();
        if (firstItem) {
          rootPath = firstItem.fullPath || `/${firstItem.name}`;
          // Use parent folder name as workspace name for files
          if (firstItem.isFile) {
            rootPath = '/workspace';
          }
          setRootPath(rootPath);
        }
      }

      if (!rootPath) {
        setIsDropLoading(false);
        return;
      }

      const nodes: FileNode[] = [];
      let fileCount = 0;
      let folderCount = 0;

      for (let i = 0; i < items.length; i++) {
        const item = items[i].webkitGetAsEntry();
        if (!item) continue;

        if (item.isFile) {
          const fileEntry = item as FileSystemFileEntry;
          const file = await new Promise<File>((resolve) => fileEntry.file(resolve));
          nodes.push({
            id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: item.name,
            path: `${rootPath}/${item.name}`,
            type: 'file',
            size: file.size,
            modifiedAt: file.lastModified,
          });
          fileCount++;
        } else if (item.isDirectory) {
          // Skip if this is the root folder we already handled
          if (isFirstDrop && items.length === 1) continue;

          const children = await readDirectoryEntry(item as FileSystemDirectoryEntry);
          nodes.push({
            id: `dir-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: item.name,
            path: `${rootPath}/${item.name}`,
            type: 'directory',
            children,
            isExpanded: false,
          });
          folderCount++;
        }
      }

      if (nodes.length > 0) {
        addFilesToTree(nodes);
        setDropFeedback(`Added ${fileCount} file${fileCount !== 1 ? 's' : ''}, ${folderCount} folder${folderCount !== 1 ? 's' : ''}`);
        setTimeout(() => setDropFeedback(null), 3000);
      }
    } catch (error) {
      console.error('Error processing dropped items:', error);
      setDropFeedback('Error adding files');
      setTimeout(() => setDropFeedback(null), 3000);
    } finally {
      setIsDropLoading(false);
    }
  }, [setDragging, fileTree.rootPath, setRootPath, addFilesToTree, readDirectoryEntry, initWorkspaceWithContent]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && fileTree.rootPath) {
      uploadFiles(files, fileTree.rootPath);
    }
  }, [uploadFiles, fileTree.rootPath]);

  const handleAddDirectory = useCallback(() => {
    // Open file picker to select a directory
    fileInputRef.current?.click();
  }, []);

  const handleSetWorkspace = useCallback(() => {
    // For demo, set a default workspace path
    const defaultPath = '/workspace';
    setRootPath(defaultPath);
  }, [setRootPath]);

  return (
    <div className="border-b border-default">
      {/* Section header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-2 hover:bg-elevated/30 transition-colors"
      >
        <span className="text-sm font-medium text-secondary">Workspace</span>
        <div className="flex items-center gap-1">
          {fileTree.rootPath && (
            <button
              onClick={(e) => { e.stopPropagation(); handleAddDirectory(); }}
              className="p-1 text-tertiary hover:text-primary transition-colors"
              title="Add files"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          )}
          <svg
            className={`w-4 h-4 text-tertiary transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* File tree content */}
      {isExpanded && (
        <div
          ref={dropZoneRef}
          data-drop-zone="filetree"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`max-h-64 overflow-y-auto relative ${fileTree.isDragging ? 'bg-accent-primary/10 border-2 border-dashed border-accent-primary/50' : ''}`}
        >
          {/* Loading overlay */}
          {isDropLoading && (
            <div className="absolute inset-0 bg-panel/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-accent-primary border-t-transparent mb-2"></div>
              <span className="text-sm text-secondary">Processing files...</span>
            </div>
          )}

          {/* Feedback toast */}
          {dropFeedback && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-success/90 text-white px-4 py-1.5 rounded-full text-xs font-medium z-20 shadow-lg animate-fade-in">
              {dropFeedback}
            </div>
          )}
          {!fileTree.rootPath ? (
            <div className="px-4 py-6 text-center">
              <div className="text-3xl mb-2 opacity-50">📁</div>
              <p className="text-xs text-tertiary mb-3">No workspace opened</p>
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleSetWorkspace}
                  className="text-xs bg-accent-primary hover:brightness-110 text-white px-3 py-1.5 rounded transition-all"
                >
                  Open Workspace
                </button>
                <label className="text-xs text-secondary hover:text-primary cursor-pointer transition-colors">
                  <input
                    type="file"
                    className="hidden"
                    // @ts-expect-error webkitdirectory is non-standard
                    webkitdirectory=""
                    directory=""
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        // Get the parent directory path from the first file
                        const firstFile = e.target.files[0];
                        const pathParts = firstFile.webkitRelativePath.split('/');
                        if (pathParts.length > 0) {
                          setRootPath(pathParts[0]);
                        }
                      }
                    }}
                  />
                  Select Folder...
                </label>
              </div>
              <p className="text-[10px] text-tertiary mt-3">
                Or drag & drop files/folders here
              </p>
            </div>
          ) : fileTree.nodes.length === 0 ? (
            <div className="px-4 py-4 text-center text-tertiary text-xs">
              Empty workspace
            </div>
          ) : (
            <div className="py-1">
              {fileTree.nodes.map((node) => (
                <FileTreeNode
                  key={node.path}
                  node={node}
                  expandedPaths={fileTree.expandedPaths}
                  selectedPath={fileTree.selectedPath}
                  onToggle={toggleFolder}
                  onSelect={selectFile}
                  onOpenFile={openFilePreview}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Sessions section component
function SessionsSection() {
  const { chat, loadSessions, createSession, selectSession } = useAppStore();
  const [isExpanded, setIsExpanded] = useState(true);

  useState(() => {
    loadSessions();
  });

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Section header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-2 hover:bg-elevated/30 transition-colors border-b border-default"
      >
        <span className="text-sm font-medium text-secondary">Sessions</span>
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); createSession(); }}
            className="p-1 text-tertiary hover:text-primary transition-colors"
            title="New session"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <svg
            className={`w-4 h-4 text-tertiary transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Session list */}
      {isExpanded && (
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
      )}
    </div>
  );
}

// Token usage footer
function TokenUsageFooter() {
  return (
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
  );
}

// Main FileTree component
export default function FileTree() {
  return (
    <div className="flex flex-col h-full">
      {/* Workspace Section */}
      <WorkspaceSection />

      {/* Sessions Section */}
      <SessionsSection />

      {/* Token usage footer */}
      <TokenUsageFooter />
    </div>
  );
}
