/**
 * File tree types for workspace directory management
 */

export interface FileNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  isExpanded?: boolean;
  isLoading?: boolean;
  size?: number;
  modifiedAt?: number;
}

export interface FileTreeState {
  rootPath: string | null;
  nodes: FileNode[];
  selectedPath: string | null;
  expandedPaths: Set<string>;
  isDragging: boolean;
}

// WebSocket payloads for file operations
export interface FileTreeListPayload {
  path: string;
  nodes: FileNode[];
}

export interface FileTreeExpandPayload {
  path: string;
  nodes: FileNode[];
}

export interface FileTreeCollapsePayload {
  path: string;
}

export interface FileTreeSelectPayload {
  path: string;
}

export interface FileUploadPayload {
  targetPath: string;
  files: {
    name: string;
    path: string;
    size: number;
    content?: string;
  }[];
}

export interface FileTreeWatchPayload {
  path: string;
  changeType: 'created' | 'modified' | 'deleted';
  node: FileNode;
}
