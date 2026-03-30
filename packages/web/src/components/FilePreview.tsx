import { useAppStore } from '../stores/appStore';
import { getLanguageLabel, type SupportedLanguage } from '@claude-web/shared';
import { useMemo, useCallback } from 'react';

// Token types for syntax highlighting
interface Token {
  type: 'keyword' | 'string' | 'comment' | 'number' | 'tag' | 'text';
  value: string;
}

// Simple tokenizer for syntax highlighting
function tokenize(code: string): Token[][] {
  const lines = code.split('\n');
  const keywords = new Set([
    'import', 'export', 'from', 'const', 'let', 'var', 'function', 'class',
    'interface', 'type', 'return', 'if', 'else', 'for', 'while', 'switch',
    'case', 'break', 'continue', 'try', 'catch', 'finally', 'async', 'await',
    'new', 'this', 'true', 'false', 'null', 'undefined', 'extends', 'implements',
    'public', 'private', 'protected', 'static', 'readonly', 'default', 'as',
    'void', 'string', 'number', 'boolean', 'any', 'unknown', 'never'
  ]);

  return lines.map(line => {
    const tokens: Token[] = [];
    let remaining = line;

    while (remaining.length > 0) {
      let matched = false;

      // Line comment
      if (remaining.startsWith('//')) {
        tokens.push({ type: 'comment', value: remaining });
        break;
      }

      // String literals
      const stringMatch = remaining.match(/^(["'`])((?:\\.|(?!\1)[^\\])*?)\1/);
      if (stringMatch) {
        tokens.push({ type: 'string', value: stringMatch[0] });
        remaining = remaining.slice(stringMatch[0].length);
        matched = true;
        continue;
      }

      // Numbers
      const numberMatch = remaining.match(/^\d+(?:\.\d+)?/);
      if (numberMatch) {
        tokens.push({ type: 'number', value: numberMatch[0] });
        remaining = remaining.slice(numberMatch[0].length);
        matched = true;
        continue;
      }

      // JSX/HTML tags
      const tagMatch = remaining.match(/^(<\/?[a-zA-Z][a-zA-Z0-9\-]*)/);
      if (tagMatch) {
        tokens.push({ type: 'tag', value: tagMatch[0] });
        remaining = remaining.slice(tagMatch[0].length);
        matched = true;
        continue;
      }

      // Keywords and identifiers
      const wordMatch = remaining.match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
      if (wordMatch) {
        const word = wordMatch[0];
        tokens.push({
          type: keywords.has(word) ? 'keyword' : 'text',
          value: word
        });
        remaining = remaining.slice(word.length);
        matched = true;
        continue;
      }

      // Whitespace and other characters - treat as text
      if (!matched) {
        const textMatch = remaining.match(/^[^a-zA-Z0-9_"'`/<]+/);
        if (textMatch) {
          tokens.push({ type: 'text', value: textMatch[0] });
          remaining = remaining.slice(textMatch[0].length);
        } else {
          tokens.push({ type: 'text', value: remaining[0] });
          remaining = remaining.slice(1);
        }
      }
    }

    return tokens.length > 0 ? tokens : [{ type: 'text', value: '' }];
  });
}

// Get CSS class for token type
function getTokenClass(type: Token['type']): string {
  switch (type) {
    case 'keyword': return 'text-accent-primary';
    case 'string': return 'text-success';
    case 'comment': return 'text-tertiary';
    case 'number': return 'text-warning';
    case 'tag': return 'text-accent-primary';
    default: return '';
  }
}

// Code block component with syntax highlighting
function CodeBlock({ code }: { code: string }) {
  const tokenizedLines = useMemo(() => tokenize(code), [code]);

  return (
    <pre className="text-sm font-mono leading-relaxed">
      <code>
        {tokenizedLines.map((tokens, lineIndex) => (
          <div key={lineIndex}>
            {tokens.map((token, tokenIndex) => (
              <span
                key={`${lineIndex}-${tokenIndex}`}
                className={getTokenClass(token.type)}
              >
                {token.value}
              </span>
            ))}
          </div>
        ))}
      </code>
    </pre>
  );
}

// Get file icon based on filename
function FileIcon({ fileName }: { fileName: string }) {
  const ext = fileName.split('.').pop()?.toLowerCase();

  // File icon colors by extension
  const iconColors: Record<string, string> = {
    'js': 'text-yellow-400',
    'jsx': 'text-yellow-400',
    'ts': 'text-blue-400',
    'tsx': 'text-blue-400',
    'vue': 'text-green-400',
    'html': 'text-orange-400',
    'css': 'text-blue-300',
    'scss': 'text-pink-400',
    'json': 'text-yellow-200',
    'md': 'text-white',
    'py': 'text-blue-400',
    'rs': 'text-orange-500',
    'go': 'text-cyan-400',
    'java': 'text-red-400',
    'cpp': 'text-blue-500',
    'c': 'text-blue-500',
  };

  const color = iconColors[ext || ''] || 'text-tertiary';

  return (
    <svg className={`w-4 h-4 ${color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

// Tab component
function Tab({
  tab,
  isActive,
  onClick,
  onClose,
}: {
  tab: { id: string; file: { name: string; path: string }; isDirty?: boolean };
  isActive: boolean;
  onClick: () => void;
  onClose: (e: React.MouseEvent) => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`group flex items-center gap-2 px-3 py-2 min-w-[120px] max-w-[200px] cursor-pointer border-r border-default transition-all ${
        isActive
          ? 'bg-panel border-t-2 border-t-accent-primary'
          : 'bg-elevated/50 hover:bg-elevated'
      }`}
    >
      <FileIcon fileName={tab.file.name} />
      <span className={`flex-1 truncate text-sm font-medium ${isActive ? 'text-white' : 'text-secondary group-hover:text-primary'}`}>
        {tab.file.name}
      </span>
      {tab.isDirty && <span className="w-1.5 h-1.5 rounded-full bg-accent-primary flex-shrink-0" />}
      <button
        onClick={onClose}
        className={`flex-shrink-0 p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-error/10 hover:text-error ${
          isActive ? 'opacity-100' : ''
        }`}
        title="Close tab"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// Collapsed sidebar button - shown when preview is hidden
function CollapsedSidebar({
  tabCount,
  onExpand,
}: {
  tabCount: number;
  onExpand: () => void;
}) {
  return (
    <div className="absolute left-60 top-0 bottom-0 w-10 z-20 flex flex-col bg-panel border-r border-default">
      {/* Header with expand button */}
      <div className="flex items-center justify-center py-3 border-b border-default">
        <button
          onClick={onExpand}
          className="p-1.5 text-tertiary hover:text-primary hover:bg-elevated rounded transition-colors"
          title="Show file preview"
        >
          <svg
            className="w-4 h-4 transition-transform -rotate-180"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Tab indicators */}
      <div className="flex-1 overflow-y-auto py-2">
        <div className="flex flex-col items-center gap-2">
          {Array.from({ length: Math.min(tabCount, 8) }).map((_, i) => (
            <div
              key={i}
              className="w-1.5 h-6 rounded-full bg-accent-primary/60"
              title={`Tab ${i + 1}`}
            />
          ))}
          {tabCount > 8 && (
            <span className="text-xs text-tertiary">+{tabCount - 8}</span>
          )}
        </div>
      </div>

      {/* Tab count badge */}
      <div className="py-2 border-t border-default text-center">
        <span className="text-xs font-medium text-accent-primary">{tabCount}</span>
      </div>
    </div>
  );
}

export default function FilePreview() {
  const {
    filePreview,
    closeFilePreview,
    toggleFilePreview,
    selectTab,
    closeAllFilePreviews
  } = useAppStore();

  const { tabs, activeTabId, isOpen } = filePreview;

  // Get active tab
  const activeTab = tabs.find(tab => tab.id === activeTabId);

  // Handle tab close
  const handleTabClose = useCallback((tabId: string) => (e: React.MouseEvent) => {
    e.stopPropagation();
    closeFilePreview(tabId);
  }, [closeFilePreview]);

  // Handle close all
  const handleCloseAll = useCallback(() => {
    closeAllFilePreviews();
  }, [closeAllFilePreviews]);

  if (tabs.length === 0) return null;

  // When collapsed, show the sidebar
  if (!isOpen) {
    return <CollapsedSidebar tabCount={tabs.length} onExpand={toggleFilePreview} />;
  }

  return (
    <div
      className="absolute left-60 right-80 top-0 bottom-0 bg-panel border-r border-default z-20 flex flex-col"
      style={{ width: 'calc(100% - 240px - 320px)' }}
    >
      {/* Tab bar */}
      <div className="flex items-center justify-between bg-elevated/30 border-b border-default flex-shrink-0">
        <div className="flex items-center overflow-x-auto scrollbar-hide flex-1">
          {tabs.map((tab) => (
            <Tab
              key={tab.id}
              tab={tab}
              isActive={tab.id === activeTabId}
              onClick={() => selectTab(tab.id)}
              onClose={handleTabClose(tab.id)}
            />
          ))}
        </div>

        {/* Toolbar buttons */}
        <div className="flex items-center gap-1 px-2 border-l border-default">
          <button
            onClick={toggleFilePreview}
            className="p-1.5 text-tertiary hover:text-primary hover:bg-elevated rounded transition-colors"
            title="Hide preview"
          >
            <svg
              className="w-4 h-4 transition-transform"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={handleCloseAll}
            className="p-1.5 text-tertiary hover:text-error hover:bg-error/10 rounded transition-colors"
            title="Close all tabs"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* File content */}
      {activeTab && (
        <div className="flex flex-col flex-1 min-h-0">
          {/* Breadcrumb / info bar */}
          <div className="flex items-center gap-3 px-4 py-2 border-b border-default bg-elevated/20 flex-shrink-0">
            <FileIcon fileName={activeTab.file.name} />
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-white truncate">{activeTab.file.name}</span>
              <span className="text-xs text-gray-400">{getLanguageLabel(activeTab.file.language as SupportedLanguage)}</span>
            </div>
            <div className="flex-1" />
            <span className="text-xs text-gray-400 truncate max-w-[200px]">{activeTab.file.path}</span>
          </div>

          {/* Code content */}
          <div className="flex-1 overflow-auto p-4">
            <div className="bg-elevated rounded-lg border border-default p-4">
              <CodeBlock code={activeTab.file.content} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
