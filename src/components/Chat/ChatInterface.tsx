import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { generateId, getGreeting } from "@/lib/utils";
import { streamChat } from "@/lib/api";
import { ChatMessage } from "./ChatMessage";
import type { ChatMessage as ChatMessageType, SSEEvent } from "@/types";

const QUICK_ACTIONS = [
  { label: "Top priorities", prompt: "What are my top priorities today?" },
  { label: "Week summary", prompt: "Summarize my week so far" },
  { label: "This week", prompt: "What's on my calendar this week?" },
  { label: "Recent notes", prompt: "Show me recent notes and ideas" },
];

interface ChatInterfaceProps {
  onStatusChange: (status: string) => void;
}

export function ChatInterface({ onStatusChange }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState("");
  const [sessionId] = useState(() => generateId());
  const [busy, setBusy] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, []);

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;

      const userMsg: ChatMessageType = {
        id: generateId(),
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };

      const assistantId = generateId();
      const assistantMsg: ChatMessageType = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setInput("");
      setBusy(true);
      onStatusChange("Thinking...");

      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }

      let accumulated = "";

      abortRef.current = streamChat(
        trimmed,
        sessionId,
        (event: SSEEvent) => {
          if (event.type === "result" && event.content) {
            accumulated = event.content;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: accumulated }
                  : m,
              ),
            );
          } else if (event.type === "thinking" || event.type === "step") {
            const label = event.agent
              ? `${event.agent} thinking...`
              : "Thinking...";
            onStatusChange(label);
          }
        },
        () => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    isStreaming: false,
                    content: accumulated || m.content || "Done.",
                  }
                : m,
            ),
          );
          setBusy(false);
          onStatusChange("Ready");
        },
        (err: Error) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    isStreaming: false,
                    content: `Error: ${err.message}`,
                  }
                : m,
            ),
          );
          setBusy(false);
          onStatusChange("Ready");
        },
      );
    },
    [busy, sessionId, onStatusChange],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage(input);
      }
    },
    [input, sendMessage],
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const greeting = getGreeting();

  return (
    <section className="chat-section" aria-label="AI Chat">
      <div
        className="chat-messages"
        id="chatMessages"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        {messages.length === 0 ? (
          <div className="chat-welcome">
            <h1 className="welcome-heading">{greeting}.</h1>
            <p className="welcome-sub">
              What would you like to accomplish today?
            </p>
          </div>
        ) : (
          messages.map((m) => <ChatMessage key={m.id} message={m} />)
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <div className="chat-input-row" id="chatInputRow">
          <textarea
            ref={textareaRef}
            className="chat-input"
            placeholder="Ask anything · create tasks · search memory"
            rows={1}
            aria-label="Chat with your AI assistant"
            aria-multiline="true"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              autoResize();
            }}
            onKeyDown={handleKeyDown}
            disabled={busy}
          />
          <button
            className="chat-submit"
            aria-label="Send message"
            title="Send (Enter)"
            onClick={() => sendMessage(input)}
            disabled={busy || !input.trim()}
          >
            {busy ? "…" : "↵"}
          </button>
        </div>
        <div className="quick-actions" id="quickActions">
          {QUICK_ACTIONS.map((qa) => (
            <button
              key={qa.label}
              className="quick-action"
              onClick={() => sendMessage(qa.prompt)}
              disabled={busy}
            >
              {qa.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
