import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/types";

interface PriorityBadgeProps {
  priority: TaskPriority;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <span className={cn("tag", `priority-${priority}`)}>{priority}</span>
  );
}

interface StatusBadgeProps {
  status: TaskStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className="text-data" style={{ fontSize: 12 }}>
      <span className={cn("status-dot", status)} />
      {status.replace("_", " ")}
    </span>
  );
}
