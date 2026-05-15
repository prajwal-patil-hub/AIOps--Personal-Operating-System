import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { CommandPalette } from "@/components/CommandPalette/CommandPalette";
import { notificationsApi } from "@/lib/api";
import { cn } from "@/lib/utils";

const SIDEBAR_KEY = "aipos_sidebar_collapsed";

export function Layout() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_KEY) === "true",
  );
  const [cmdOpen, setCmdOpen] = useState(false);
  const [agentStatus, setAgentStatus] = useState("Ready");

  const { data: notifCountData } = useQuery({
    queryKey: ["notifications", "count"],
    queryFn: notificationsApi.count,
    refetchInterval: 60_000,
  });

  const notifCount = notifCountData?.count ?? 0;

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className={cn("layout", collapsed && "sidebar-collapsed")} id="layout">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((v) => !v)}
        notifCount={notifCount}
      />
      <main className="main" id="main">
        <Topbar
          agentStatus={agentStatus}
          onCommandPalette={() => setCmdOpen(true)}
        />
        <Outlet context={{ setAgentStatus }} />
      </main>
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
      />
    </div>
  );
}
