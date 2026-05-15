import { useEffect, useState } from "react";

interface TopbarProps {
  agentStatus: string;
  onCommandPalette: () => void;
}

export function Topbar({ agentStatus, onCommandPalette }: TopbarProps) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const isThinking = agentStatus.toLowerCase().includes("thinking");

  return (
    <header className="topbar">
      <div className="topbar-left">
        <time className="mono text-muted">{dateStr}</time>
        <span className="dot-sep" aria-hidden="true">
          ·
        </span>
        <span
          className={`status-indicator${isThinking ? " thinking" : ""}`}
          aria-live="polite"
        >
          {agentStatus}
        </span>
      </div>
      <div className="topbar-right">
        <kbd
          className="kbd-hint"
          role="button"
          tabIndex={0}
          aria-label="Open command palette — Cmd K"
          onClick={onCommandPalette}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") onCommandPalette();
          }}
        >
          ⌘K
        </kbd>
      </div>
    </header>
  );
}
