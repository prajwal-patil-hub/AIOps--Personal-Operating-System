import type { ChatMessage as ChatMessageType } from "@/types";
import { formatRelative } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={cn("chat-message", isUser ? "user" : "assistant")}>
      <div className="message-bubble">
        <div className="message-content">
          {message.content}
          {message.isStreaming ? (
            <span className="cursor-blink" aria-hidden="true">
              ▋
            </span>
          ) : null}
        </div>
        <time className="message-time">
          {formatRelative(message.timestamp.toISOString())}
        </time>
      </div>
    </div>
  );
}
