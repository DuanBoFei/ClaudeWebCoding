import { useAppStore } from '../stores/appStore';
import { getLanguageLabel, type SupportedLanguage } from '@claude-web/shared';
import { useMemo } from 'react';

// Simple syntax highlighting component
function CodeBlock({ code, language }: { code: string; language: string }) {
  const highlightedCode = useMemo(() => {
    // Very basic syntax highlighting
    let html = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Comments
    html = html.replace(
      /(\/\/.*$|#.*$|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)/gm,
      '<span class="text-tertiary">$1</span>'
    );

    // Strings
    html = html.replace(
      /(["'`])(.*?)(\1)/g,
      '<span class="text-success">$1$2$3</span>'
    );

    // Keywords
    const keywords = [
      'import', 'export', 'from', 'const', 'let', 'var', 'function', 'class',
      'interface', 'type', 'return', 'if', 'else', 'for', 'while', 'switch',
      'case', 'break', 'continue', 'try', 'catch', 'finally', 'async', 'await',
      'new', 'this', 'true', 'false', 'null', 'undefined', 'extends', 'implements',
      'public', 'private', 'protected', 'static', 'readonly', 'default', 'as'
    ];
    const keywordRegex = new RegExp(`\\b(${keywords.join('|')})\\b`, 'g');
    html = html.replace(keywordRegex, '<span class="text-accent-primary">$1</span>');

    // Numbers
    html = html.replace(/\b(\d+)\b/g, '<span class="text-warning">$1</span>');

    return html;
  }, [code]);

  return (
    <pre className="text-sm font-mono leading-relaxed">
      <code dangerouslySetInnerHTML={{ __html: highlightedCode }} />
    </pre>
  );
}

export default function FilePreview() {
  const { filePreview, closeFilePreview, toggleFilePreview } = useAppStore();

  if (!filePreview.file) return null;

  const { file, isOpen } = filePreview;

  return (
    <div
      className={`absolute left-60 right-80 top-0 bottom-0 bg-panel border-r border-default transition-transform duration-300 z-20 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
      style={{ width: isOpen ? 'calc(100% - 240px - 320px)' : '0' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-default bg-elevated/30">
        <div className="flex items-center gap-3 min-w-0">
          <svg className="w-5 h-5 text-accent-primary flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-primary truncate">{file.name}</h3>
            <p className="text-xs text-tertiary">{getLanguageLabel(file.language as SupportedLanguage)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle button */}
          <button
            onClick={toggleFilePreview}
            className="p-1.5 text-tertiary hover:text-primary hover:bg-elevated rounded transition-colors"
            title={isOpen ? 'Hide preview' : 'Show preview'}
          >
            <svg
              className={`w-4 h-4 transition-transform ${isOpen ? '' : 'rotate-180'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>

          {/* Close button */}
          <button
            onClick={closeFilePreview}
            className="p-1.5 text-tertiary hover:text-error hover:bg-error/10 rounded transition-colors"
            title="Close preview"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* File content */}
      <div className="flex-1 overflow-auto p-4 h-[calc(100%-60px)]">
        {isOpen && (
          <div className="bg-elevated rounded-lg border border-default p-4">
            <CodeBlock code={file.content} language={file.language} />
          </div>
        )}
      </div>

      {/* Collapsed tab (when hidden) */}
      {!isOpen && (
        <button
          onClick={toggleFilePreview}
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full bg-panel border border-l-0 border-default rounded-r-lg p-2 shadow-lg hover:bg-elevated transition-colors"
          title={`Show ${file.name}`}
        >
          <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}
    </div>
  );
}
