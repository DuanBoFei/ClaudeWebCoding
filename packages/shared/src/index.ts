// Result type
export type { Result } from './types/result.js';
export { ok, err } from './types/result.js';

// WebSocket protocol
export type {
  WSMessage,
  WSMessageType,
  ChatSendPayload,
  ChatDeltaPayload,
  ChatCompletePayload,
  ToolStartPayload,
  ToolProgressPayload,
  ToolCompletePayload,
  AgentNode,
  AgentTreeUpdatePayload,
  HILRequestPayload,
  HILResponsePayload,
  PTYInputPayload,
  PTYOutputPayload,
  PTYResizePayload,
} from './types/ws.js';

// Session types
export type { Session, Message, ToolCallInfo } from './types/session.js';

// HIL types
export type {
  HILRequest,
  HILResponse,
  HILStatus,
  HILRequestWithStatus,
} from './types/hil.js';
export { RISK_LEVEL_COLORS, RISK_LEVEL_LABELS } from './types/hil.js';

// File tree types
export type {
  FileNode,
  FileTreeState,
  FileTreeListPayload,
  FileTreeExpandPayload,
  FileTreeCollapsePayload,
  FileTreeSelectPayload,
  FileUploadPayload,
  FileTreeWatchPayload,
} from './types/filetree.js';

// File preview types
export type {
  FilePreviewState,
  FilePreviewFile,
  SupportedLanguage,
} from './types/filepreview.js';
export { getLanguageFromFilename, getLanguageLabel } from './types/filepreview.js';
