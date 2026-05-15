export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";
export type TaskPriority = "urgent" | "high" | "medium" | "low";
export type MemoryType = "episodic" | "semantic" | "procedural" | "note";
export type NotificationUrgency = "critical" | "high" | "normal" | "low";

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  tags: string[];
  source: string;
  created_at: string;
  updated_at: string;
}

export interface Memory {
  id: string;
  user_id: string;
  content: string;
  type: MemoryType;
  source: string;
  tags: string[];
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  attendees: string[];
  external_id: string | null;
  created_at: string;
}

export interface Insight {
  id: string;
  user_id: string;
  insight_type: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  urgency: NotificationUrgency;
  is_read: boolean;
  source: string;
  created_at: string;
}

export interface IntegrationStatus {
  google: boolean;
  notion: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export interface SSEEvent {
  type: "thinking" | "result" | "error" | "step";
  content?: string;
  message?: string;
  agent?: string;
}
