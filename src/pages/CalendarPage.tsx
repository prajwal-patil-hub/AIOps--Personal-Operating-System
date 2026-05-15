import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { eventsApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import type { CalendarEvent } from "@/types";

const DAY_OPTIONS = [
  { value: 7, label: "Next 7 days" },
  { value: 14, label: "Next 14 days" },
  { value: 30, label: "Next 30 days" },
];

export function CalendarPage() {
  const [days, setDays] = useState(30);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["events", days],
    queryFn: () => eventsApi.list(days),
  });

  return (
    <div className="view active" id="view-calendar">
      <div className="section-header">
        <h2
          style={{
            fontSize: 18,
            fontWeight: 400,
            color: "var(--text-primary)",
          }}
        >
          Calendar
        </h2>
        <div style={{ display: "flex", gap: "var(--s3)" }}>
          <select
            className="select btn-sm"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Date range"
          >
            {DAY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div id="calendarList">
        {isLoading ? (
          <div className="empty-state">
            <div className="empty-body">Loading events...</div>
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            icon="◷"
            title="No events found"
            body="Connect Google Calendar to sync your events, or add them manually."
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--s3)",
            }}
          >
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EventCard({ event }: { event: CalendarEvent }) {
  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "var(--s4)",
        }}
      >
        <div>
          <div
            style={{
              fontWeight: 500,
              color: "var(--text-primary)",
              marginBottom: "var(--s1)",
            }}
          >
            {event.title}
          </div>
          {event.description ? (
            <div
              style={{ fontSize: 13, color: "var(--text-secondary)" }}
            >
              {event.description}
            </div>
          ) : null}
          {event.attendees?.length > 0 ? (
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted)",
                marginTop: "var(--s2)",
              }}
            >
              {event.attendees.join(", ")}
            </div>
          ) : null}
        </div>
        <div
          style={{
            textAlign: "right",
            flexShrink: 0,
          }}
        >
          <div className="text-data" style={{ fontSize: 12 }}>
            {formatDateTime(event.start_time)}
          </div>
          <div
            className="text-muted"
            style={{ fontSize: 11, marginTop: "var(--s1)" }}
          >
            → {formatDateTime(event.end_time)}
          </div>
        </div>
      </div>
    </div>
  );
}
