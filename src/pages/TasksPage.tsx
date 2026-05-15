import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { tasksApi } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/hooks/useToast";
import type { Task, TaskStatus } from "@/types";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "blocked", label: "Blocked" },
  { value: "done", label: "Done" },
];

export function TasksPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", statusFilter],
    queryFn: () => tasksApi.list(statusFilter),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      tasksApi.update(id, { status }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: () => toast("Failed to update task", "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tasksApi.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tasks"] });
      toast("Task deleted", "success");
    },
    onError: () => toast("Failed to delete task", "error"),
  });

  return (
    <div className="view active" id="view-tasks">
      <div className="section-header">
        <h2 style={{ fontSize: 18, fontWeight: 400, color: "var(--text-primary)" }}>
          Tasks
        </h2>
        <div style={{ display: "flex", gap: "var(--s3)", alignItems: "center" }}>
          <select
            className="select btn-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Link to="/tasks/new">
            <Button variant="primary" size="sm">
              + New Task
            </Button>
          </Link>
        </div>
      </div>

      <div id="taskList" className="table-wrap">
        {isLoading ? (
          <div className="empty-state">
            <div className="empty-body">Loading tasks...</div>
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon="◎"
            title="No tasks"
            body="Ask the AI to create tasks or use the New Task button."
          />
        ) : (
          <TaskTable
            tasks={tasks}
            onStatusChange={(id, status) =>
              updateMutation.mutate({ id, status })
            }
            onDelete={(id) => deleteMutation.mutate(id)}
          />
        )}
      </div>
    </div>
  );
}

interface TaskTableProps {
  tasks: Task[];
  onStatusChange: (id: string, status: TaskStatus) => void;
  onDelete: (id: string) => void;
}

const STATUS_VALUES: TaskStatus[] = ["todo", "in_progress", "blocked", "done"];

function TaskTable({ tasks, onStatusChange, onDelete }: TaskTableProps) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Task</th>
          <th>Priority</th>
          <th>Status</th>
          <th>Due</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody className="stagger">
        {tasks.map((t) => (
          <tr key={t.id}>
            <td>
              <span className={`status-dot ${t.status}`} />
              {t.title}
            </td>
            <td>
              <PriorityBadge priority={t.priority} />
            </td>
            <td>
              <StatusBadge status={t.status} />
            </td>
            <td className="text-data" style={{ fontSize: 12 }}>
              {t.due_date ? formatDate(t.due_date) : "—"}
            </td>
            <td>
              <div style={{ display: "flex", gap: "var(--s2)", alignItems: "center" }}>
                <select
                  className="select btn-sm"
                  value={t.status}
                  onChange={(e) =>
                    onStatusChange(t.id, e.target.value as TaskStatus)
                  }
                  aria-label={`Change status for ${t.title}`}
                  style={{ fontSize: 11, padding: "2px 6px" }}
                >
                  {STATUS_VALUES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onDelete(t.id)}
                  aria-label={`Delete ${t.title}`}
                  style={{ padding: "2px 8px", fontSize: 11 }}
                >
                  ×
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
