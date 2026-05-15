import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { insightsApi } from "@/lib/api";
import { formatRelative } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/hooks/useToast";
import type { Insight } from "@/types";

export function InsightsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: insights = [], isLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: () => insightsApi.list(),
  });

  const generateMutation = useMutation({
    mutationFn: insightsApi.generate,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["insights"] });
      toast("Insight generation started", "success");
    },
    onError: () => toast("Failed to generate insight", "error"),
  });

  const markReadMutation = useMutation({
    mutationFn: insightsApi.markRead,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["insights"] }),
  });

  return (
    <div className="view active" id="view-insights">
      <div className="section-header">
        <h2
          style={{
            fontSize: 18,
            fontWeight: 400,
            color: "var(--text-primary)",
          }}
        >
          Insights
        </h2>
        <Button
          size="sm"
          onClick={() => generateMutation.mutate()}
          loading={generateMutation.isPending}
        >
          Generate now
        </Button>
      </div>

      <div id="insightsList">
        {isLoading ? (
          <div className="empty-state">
            <div className="empty-body">Loading insights...</div>
          </div>
        ) : insights.length === 0 ? (
          <EmptyState
            icon="◈"
            title="No insights yet"
            body='Insights are generated automatically each morning at 7am. Click "Generate now" to create one immediately.'
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--s4)",
            }}
          >
            {insights.map((insight) => (
              <InsightCard
                key={insight.id}
                insight={insight}
                onMarkRead={() => markReadMutation.mutate(insight.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface InsightCardProps {
  insight: Insight;
  onMarkRead: () => void;
}

function InsightCard({ insight, onMarkRead }: InsightCardProps) {
  return (
    <div className={`card${!insight.is_read ? " card-unread" : ""}`}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "var(--s4)",
          marginBottom: "var(--s3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "var(--s2)" }}>
          {!insight.is_read ? (
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "var(--accent-teal)",
                flexShrink: 0,
                display: "inline-block",
              }}
              aria-hidden="true"
            />
          ) : null}
          <span className="tag" style={{ fontSize: 11 }}>
            {insight.insight_type}
          </span>
        </div>
        <div
          style={{ display: "flex", alignItems: "center", gap: "var(--s3)" }}
        >
          <time className="text-data" style={{ fontSize: 11 }}>
            {formatRelative(insight.created_at)}
          </time>
          {!insight.is_read ? (
            <Button size="sm" onClick={onMarkRead} style={{ fontSize: 11 }}>
              Mark read
            </Button>
          ) : null}
        </div>
      </div>
      <p
        style={{
          color: "var(--text-primary)",
          fontSize: 14,
          lineHeight: 1.7,
          margin: 0,
          whiteSpace: "pre-wrap",
        }}
      >
        {insight.content}
      </p>
    </div>
  );
}
