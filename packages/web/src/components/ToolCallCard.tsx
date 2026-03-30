import { useState } from 'react';

interface ToolCall {
  id: string;
  name: string;
  args: Record<string, string | number | boolean | null>;
  status: 'pending' | 'running' | 'completed' | 'error';
  result?: string | Record<string, unknown>;
  error?: string;
  duration?: number;
}

interface Props {
  toolCall: ToolCall;
}

export default function ToolCallCard({ toolCall }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);

  const isRunning = toolCall.status === 'running';
  const isCompleted = toolCall.status === 'completed';
  const isError = toolCall.status === 'error';

  const formatDuration = (ms?: number): string => {
    if (!ms) return '';
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`;
  };

  const formatArgs = (): string => {
    try {
      return JSON.stringify(toolCall.args, null, 2);
    } catch {
      return String(toolCall.args);
    }
  };

  const formatResult = (): string => {
    if (!toolCall.result) return '';
    if (typeof toolCall.result === 'string') return toolCall.result;
    try {
      return JSON.stringify(toolCall.result, null, 2);
    } catch {
      return String(toolCall.result);
    }
  };

  const getStatusColor = (): string => {
    if (isRunning) return 'border-accent-primary/50 bg-accent-primary/5';
    if (isCompleted) return 'border-success/50 bg-success/5';
    if (isError) return 'border-error/50 bg-error/5';
    return 'border-default bg-elevated/30';
  };

  const argsText: string = formatArgs();
  const resultText: string = formatResult();

  return (
    <div className={`rounded-lg border ${getStatusColor()} overflow-hidden`}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-elevated/50"
      >
        {isRunning ? (
          <div className="w-4 h-4 border-2 border-accent-primary/30 border-t-accent-primary rounded-full animate-spin" />
        ) : isCompleted ? (
          <svg className="w-4 h-4 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : isError ? (
          <svg className="w-4 h-4 text-error" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <div className="w-4 h-4 rounded-full border-2 border-tertiary" />
        )}

        <span className="font-medium text-sm text-primary flex-1 truncate">{toolCall.name}</span>

        {toolCall.duration && (
          <span className="text-xs text-tertiary">{formatDuration(toolCall.duration)}</span>
        )}

        <svg
          className={`w-4 h-4 text-tertiary transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="border-t border-default">
          <div className="p-4">
            <div className="text-xs font-medium text-tertiary mb-2">Arguments</div>
            <pre className="bg-elevated rounded p-3 text-xs font-mono text-primary overflow-x-auto">
              {argsText}
            </pre>
          </div>

          {isCompleted && resultText && (
            <div className="px-4 pb-4">
              <div className="text-xs font-medium text-success mb-2">Result</div>
              <pre className="bg-success/5 border border-success/20 rounded p-3 text-xs font-mono text-primary overflow-x-auto max-h-48">
                {resultText}
              </pre>
            </div>
          )}

          {isError && toolCall.error && (
            <div className="px-4 pb-4">
              <div className="text-xs font-medium text-error mb-2">Error</div>
              <pre className="bg-error/5 border border-error/20 rounded p-3 text-xs font-mono text-error overflow-x-auto">
                {toolCall.error}
              </pre>
            </div>
          )}

          {isRunning && (
            <div className="px-4 pb-4">
              <div className="flex items-center gap-2 text-xs text-accent-primary">
                <div className="w-2 h-2 bg-accent-primary rounded-full animate-pulse" />
                Executing...
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
