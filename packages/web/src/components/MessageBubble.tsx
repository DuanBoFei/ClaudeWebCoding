import type { Message, ToolCallInfo } from '@claude-web/shared';
import ToolCallCard from './ToolCallCard';

interface Props {
  message: Message;
  isStreaming: boolean;
  isLast: boolean;
}

export default function MessageBubble({ message, isStreaming }: Props) {
  const isUser = message.role === 'user';
  const toolCalls = message.metadata?.toolCalls || [];

  return (
    <div className={`flex gap-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className="flex-shrink-0">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
            isUser
              ? 'bg-accent-primary text-white'
              : 'bg-accent-secondary text-white'
          }`}
        >
          {isUser ? 'U' : 'C'}
        </div>
      </div>

      {/* Content */}
      <div className={`flex-1 max-w-3xl ${isUser ? 'text-right' : ''}`}>
        <div
          className={`inline-block text-left px-4 py-3 rounded-2xl ${
            isUser
              ? 'bg-accent-primary text-white rounded-br-md'
              : 'bg-elevated text-primary rounded-bl-md'
          }`}
        >
          <div className="whitespace-pre-wrap text-sm leading-relaxed">
            {message.content}
            {isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-accent-primary animate-pulse" />
            )}
          </div>
        </div>

        {/* Tool Calls */}
        {!isUser && toolCalls.length > 0 && (
          <div className="mt-3 space-y-2 text-left">
            {toolCalls.map((tool: ToolCallInfo) => (
              <ToolCallCard
                key={tool.id}
                toolCall={{
                  id: tool.id,
                  name: tool.name,
                  args: tool.args as Record<string, string | number | boolean | null>,
                  status: tool.status,
                  result: tool.result as string | Record<string, unknown> | undefined,
                  error: tool.error,
                  duration: tool.duration,
                }}
              />
            ))}
          </div>
        )}

        {/* Timestamp */}
        <div className="text-xs text-tertiary mt-1">
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </div>
  );
}
