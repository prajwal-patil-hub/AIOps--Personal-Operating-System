import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", icon: "◈", label: "Dashboard", end: true },
  { to: "/tasks", icon: "◎", label: "Tasks" },
  { to: "/calendar", icon: "◷", label: "Calendar" },
  { to: "/memory", icon: "◉", label: "Memory" },
  { to: "/insights", icon: "◈", label: "Insights" },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  notifCount: number;
}

export function Sidebar({ collapsed, onToggle, notifCount }: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Navigation">
      <div className="sidebar-header">
        <span className="logo" aria-label="AIPOS">
          AIPOS
        </span>
        <button
          onClick={onToggle}
          className="sidebar-toggle"
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          {collapsed ? "→" : "←"}
        </button>
      </div>

      <nav className="nav" role="navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn("nav-item", isActive && "active")
            }
          >
            <span className="nav-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div
          className="notification-bell"
          tabIndex={0}
          role="button"
          aria-label={`Notifications${notifCount > 0 ? ` — ${notifCount} unread` : ""}`}
        >
          <span aria-hidden="true">◎</span>
          {notifCount > 0 ? (
            <span className="notif-badge" aria-live="polite">
              {notifCount > 99 ? "99+" : notifCount}
            </span>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
