/**
 * API client — all fetch() calls to the Flask backend.
 * Base URL auto-detects: same origin in production, localhost:5000 in dev.
 */

const API_BASE = window.location.port === '5500' || window.location.protocol === 'file:'
  ? 'http://localhost:5000'
  : '';

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'X-User-ID': 'default',
};

async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`, { headers: DEFAULT_HEADERS });
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json();
}

async function apiPost(path, body = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: DEFAULT_HEADERS,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed: ${res.status}`);
  return res.json();
}

async function apiPatch(path, body = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'PATCH',
    headers: DEFAULT_HEADERS,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${path} failed: ${res.status}`);
  return res.json();
}

async function apiDelete(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'DELETE',
    headers: DEFAULT_HEADERS,
  });
  if (!res.ok) throw new Error(`DELETE ${path} failed: ${res.status}`);
  return res.json();
}

/**
 * Chat SSE stream — calls /api/agents/chat and yields events.
 * onChunk(event): called for each SSE event object
 * Returns: abort controller (call abort() to stop)
 */
function chatStream(message, sessionId, onChunk) {
  const controller = new AbortController();

  fetch(`${API_BASE}/api/agents/chat`, {
    method: 'POST',
    headers: DEFAULT_HEADERS,
    body: JSON.stringify({ message, session_id: sessionId }),
    signal: controller.signal,
  }).then(async (res) => {
    if (!res.ok) {
      onChunk({ type: 'error', message: `Server error: ${res.status}` });
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // last incomplete line stays in buffer

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const raw = line.slice(6).trim();
        if (raw === '[DONE]') {
          onChunk({ type: 'done' });
          return;
        }
        try {
          onChunk(JSON.parse(raw));
        } catch (e) {
          // ignore malformed SSE lines
        }
      }
    }
  }).catch((err) => {
    if (err.name !== 'AbortError') {
      onChunk({ type: 'error', message: err.message });
    }
  });

  return controller;
}

// ── Named API methods ─────────────────────────────────────────────────────

const API = {
  // Tasks
  tasks: {
    list: (status = 'all', priority = 'all') =>
      apiGet(`/api/tasks?status=${status}&priority=${priority}`),
    create: (data) => apiPost('/api/tasks', data),
    update: (id, data) => apiPatch(`/api/tasks/${id}`, data),
    delete: (id) => apiDelete(`/api/tasks/${id}`),
  },

  // Memory
  memory: {
    search: (query, limit = 10, type = null) =>
      apiPost('/api/memory/search', { query, limit, type }),
    store: (content, type = 'note') =>
      apiPost('/api/memory/store', { content, type }),
    recent: (hours = 24) =>
      apiGet(`/api/memory/recent?hours=${hours}`),
  },

  // Events
  events: {
    list: (days = 30) => apiGet(`/api/events?days=${days}`),
    create: (data) => apiPost('/api/events', data),
    delete: (id) => apiDelete(`/api/events/${id}`),
  },

  // Insights
  insights: {
    list: (limit = 10) => apiGet(`/api/insights?limit=${limit}`),
    generate: () => apiPost('/api/insights/generate'),
    markRead: (id) => apiPatch(`/api/insights/${id}/read`),
  },

  // Notifications
  notifications: {
    list: (unreadOnly = false) =>
      apiGet(`/api/notifications?unread=${unreadOnly}`),
    count: () => apiGet('/api/notifications/count'),
    markRead: (id) => apiPatch(`/api/notifications/${id}/read`),
    markAllRead: () => apiPatch('/api/notifications/read-all'),
  },

  // Integrations
  integrations: {
    status: () => apiGet('/api/integrations/status'),
    syncGmail: () => apiPost('/api/integrations/sync/gmail'),
    syncCalendar: () => apiPost('/api/integrations/sync/calendar'),
    syncNotion: () => apiPost('/api/integrations/sync/notion'),
  },
};
