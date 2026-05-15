import type {
  Task,
  TaskStatus,
  TaskPriority,
  Memory,
  MemoryType,
  CalendarEvent,
  Insight,
  Notification,
  IntegrationStatus,
  SSEEvent,
} from "@/types";

const DEFAULT_HEADERS: Record<string, string> = {
  "Content-Type": "application/json",
  "X-User-ID": "default",
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: { ...DEFAULT_HEADERS, ...options?.headers },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ── Tasks ────────────────────────────────────────────────────────────────────

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority?: TaskPriority;
  due_date?: string | null;
  tags?: string[];
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  tags?: string[];
}

export const tasksApi = {
  list: (status = "all", priority = "all", limit = 50) =>
    request<Task[]>(`/api/tasks?status=${status}&priority=${priority}&limit=${limit}`),

  create: (payload: CreateTaskPayload) =>
    request<Task>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateTaskPayload) =>
    request<Task>(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  delete: (id: string) =>
    request<{ deleted: boolean }>(`/api/tasks/${id}`, { method: "DELETE" }),
};

// ── Memory ───────────────────────────────────────────────────────────────────

export const memoryApi = {
  search: (query: string, limit = 10, memoryType?: MemoryType) =>
    request<Memory[]>("/api/memory/search", {
      method: "POST",
      body: JSON.stringify({
        query,
        limit,
        type: memoryType,
      }),
    }),

  store: (content: string, memoryType: MemoryType = "note", source = "manual") =>
    request<{ id: string }>("/api/memory/store", {
      method: "POST",
      body: JSON.stringify({ content, type: memoryType, source }),
    }),

  recent: (hours = 24) => request<Memory[]>(`/api/memory/recent?hours=${hours}`),
};

// ── Events ───────────────────────────────────────────────────────────────────

export const eventsApi = {
  list: (days = 30) => request<CalendarEvent[]>(`/api/events?days=${days}`),

  create: (payload: Partial<CalendarEvent>) =>
    request<CalendarEvent>("/api/events", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  delete: (id: string) =>
    request<{ deleted: boolean }>(`/api/events/${id}`, { method: "DELETE" }),
};

// ── Insights ─────────────────────────────────────────────────────────────────

export const insightsApi = {
  list: (unreadOnly = false) =>
    request<Insight[]>(`/api/insights?unread=${String(unreadOnly)}`),

  markRead: (id: string) =>
    request<{ ok: boolean }>(`/api/insights/${id}/read`, { method: "PATCH" }),

  generate: () =>
    request<{ status: string }>("/api/insights/generate", { method: "POST" }),
};

// ── Notifications ─────────────────────────────────────────────────────────────

export const notificationsApi = {
  list: (unreadOnly = false) =>
    request<Notification[]>(`/api/notifications?unread=${String(unreadOnly)}`),

  count: () => request<{ count: number }>("/api/notifications/count"),

  markRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id}/read`, {
      method: "PATCH",
    }),

  markAllRead: () =>
    request<{ ok: boolean }>("/api/notifications/read-all", {
      method: "PATCH",
    }),
};

// ── Integrations ──────────────────────────────────────────────────────────────

export const integrationsApi = {
  status: () => request<IntegrationStatus>("/api/integrations/status"),

  syncGmail: () =>
    request<{ status: string }>("/api/integrations/sync/gmail", {
      method: "POST",
    }),

  syncCalendar: () =>
    request<{ status: string }>("/api/integrations/sync/calendar", {
      method: "POST",
    }),

  syncNotion: () =>
    request<{ status: string }>("/api/integrations/sync/notion", {
      method: "POST",
    }),
};

// ── Chat (SSE streaming) ──────────────────────────────────────────────────────

export function streamChat(
  message: string,
  sessionId: string,
  onEvent: (event: SSEEvent) => void,
  onDone: () => void,
  onError: (err: Error) => void,
): AbortController {
  const controller = new AbortController();

  fetch("/api/agents/chat", {
    method: "POST",
    headers: DEFAULT_HEADERS,
    body: JSON.stringify({ message, session_id: sessionId }),
    signal: controller.signal,
  })
    .then(async (res) => {
      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") {
            onDone();
            return;
          }
          try {
            const event = JSON.parse(raw) as SSEEvent;
            onEvent(event);
          } catch {
            // skip malformed SSE lines
          }
        }
      }

      onDone();
    })
    .catch((err: unknown) => {
      if (err instanceof Error && err.name !== "AbortError") {
        onError(err);
      }
    });

  return controller;
}
