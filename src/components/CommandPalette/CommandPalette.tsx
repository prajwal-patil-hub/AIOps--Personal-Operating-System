import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

interface Command {
  id: string;
  label: string;
  category: string;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const COMMANDS: Command[] = [
    {
      id: "nav-dashboard",
      label: "Go to Dashboard",
      category: "Navigation",
      action: () => navigate("/"),
    },
    {
      id: "nav-tasks",
      label: "Go to Tasks",
      category: "Navigation",
      action: () => navigate("/tasks"),
    },
    {
      id: "nav-calendar",
      label: "Go to Calendar",
      category: "Navigation",
      action: () => navigate("/calendar"),
    },
    {
      id: "nav-memory",
      label: "Go to Memory",
      category: "Navigation",
      action: () => navigate("/memory"),
    },
    {
      id: "nav-insights",
      label: "Go to Insights",
      category: "Navigation",
      action: () => navigate("/insights"),
    },
    {
      id: "create-task",
      label: "Create New Task",
      category: "Actions",
      action: () => navigate("/tasks/new"),
    },
  ];

  const filtered = query
    ? COMMANDS.filter((c) =>
        c.label.toLowerCase().includes(query.toLowerCase()),
      )
    : COMMANDS;

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="cmd-palette"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="cmd-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="cmd-panel scale-in">
        <input
          ref={inputRef}
          type="text"
          className="cmd-input"
          placeholder="Type a command or navigate..."
          autoComplete="off"
          spellCheck={false}
          aria-label="Command input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
            if (e.key === "Enter" && filtered[0]) {
              filtered[0].action();
              onClose();
            }
          }}
        />
        <div className="cmd-results" role="listbox">
          {filtered.length === 0 ? (
            <div className="cmd-empty">No commands found</div>
          ) : (
            filtered.map((cmd) => (
              <div
                key={cmd.id}
                className="cmd-item"
                role="option"
                aria-selected="false"
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    cmd.action();
                    onClose();
                  }
                }}
                tabIndex={0}
              >
                <span className="cmd-item-category">{cmd.category}</span>
                <span className="cmd-item-label">{cmd.label}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
