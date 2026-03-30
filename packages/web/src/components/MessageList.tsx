import { useRef, useEffect } from 'react';
import type { Message } from '@claude-web/shared';
import MessageBubble from './MessageBubble';

interface Props {
  messages: Message[];
  streamingContent: string;
  isStreaming: boolean;
}

export default function MessageList({ messages, streamingContent, isStreaming }: Props) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  return (
    <div className="space-y-4">
      {messages.map((message, index) => (
        <MessageBubble
          key={message.id}
          message={message}
          isStreaming={false}
          isLast={index === messages.length - 1}
        />
      ))}
      {isStreaming && (
        <MessageBubble
          message={{
            id: 'streaming',
            sessionId: messages[0]?.sessionId || '',
            role: 'assistant',
            content: streamingContent,
            timestamp: Date.now(),
          }}
          isStreaming={true}
          isLast={true}
        />
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}
