import { useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/hooks/useToast";

const ticketSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title must be under 200 characters"),
  description: z.string().max(2000, "Description must be under 2000 characters").optional(),
  priority: z.enum(["urgent", "high", "medium", "low"]),
  due_date: z.string().optional(),
  tags: z.string().optional(),
});

type TicketFormValues = z.infer<typeof ticketSchema>;

const PRIORITY_OPTIONS = [
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
  { value: "low", label: "Low" },
];

export function CreateTicketPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      due_date: "",
      tags: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: TicketFormValues) => {
      const tags = values.tags
        ? values.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : [];
      return tasksApi.create({
        title: values.title,
        description: values.description ?? "",
        priority: values.priority,
        due_date: values.due_date || null,
        tags,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tasks"] });
      toast("Task created successfully", "success");
      navigate("/tasks");
    },
    onError: (err: Error) => {
      toast(err.message || "Failed to create task", "error");
    },
  });

  const onSubmit = handleSubmit((values) => {
    createMutation.mutate(values);
  });

  return (
    <div className="view active" id="view-create-ticket">
      <div className="section-header">
        <h2
          style={{
            fontSize: 18,
            fontWeight: 400,
            color: "var(--text-primary)",
          }}
        >
          New Task
        </h2>
      </div>

      <div style={{ maxWidth: 560 }}>
        <form onSubmit={onSubmit} noValidate>
          <Input
            id="ticket-title"
            label="Title *"
            placeholder="What needs to be done?"
            autoFocus
            error={errors.title?.message}
            {...register("title")}
          />

          <div className="form-group">
            <label className="form-label" htmlFor="ticket-description">
              Description
            </label>
            <textarea
              id="ticket-description"
              className="input"
              rows={3}
              placeholder="Additional context or details..."
              {...register("description")}
            />
            {errors.description ? (
              <span className="form-error">{errors.description.message}</span>
            ) : null}
          </div>

          <Controller
            name="priority"
            control={control}
            render={({ field }) => (
              <Select
                id="ticket-priority"
                label="Priority"
                options={PRIORITY_OPTIONS}
                error={errors.priority?.message}
                {...field}
              />
            )}
          />

          <Input
            id="ticket-due"
            label="Due date (optional)"
            type="datetime-local"
            error={errors.due_date?.message}
            {...register("due_date")}
          />

          <Input
            id="ticket-tags"
            label="Tags (comma-separated)"
            placeholder="e.g. frontend, urgent, Q4"
            error={errors.tags?.message}
            {...register("tags")}
          />

          <div
            className="modal-footer"
            style={{ paddingTop: "var(--s6)", borderTop: "1px solid var(--border)" }}
          >
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate("/tasks")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting || createMutation.isPending}
            >
              Create Task
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
