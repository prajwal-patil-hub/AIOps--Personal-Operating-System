import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { memoryApi } from "@/lib/api";
import { formatRelative } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/hooks/useToast";
import type { Memory, MemoryType } from "@/types";

const TYPE_FILTERS: Array<{ type: MemoryType | "all"; label: string }> = [
  { type: "all", label: "All" },
  { type: "episodic", label: "Events" },
  { type: "semantic", label: "Facts" },
  { type: "note", label: "Notes" },
];

export function MemoryPage() {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<MemoryType | "all">("all");
  const [results, setResults] = useState<Memory[] | null>(null);
  const { toast } = useToast();

  const searchMutation = useMutation({
    mutationFn: () =>
      memoryApi.search(
        query,
        20,
        typeFilter !== "all" ? typeFilter : undefined,
      ),
    onSuccess: (data) => setResults(data),
    onError: () => toast("Search failed. Check backend connection.", "error"),
  });

  const handleSearch = () => {
    if (!query.trim()) return;
    searchMutation.mutate();
  };

  return (
    <div className="view active" id="view-memory">
      <div className="section-header">
        <h2
          style={{
            fontSize: 18,
            fontWeight: 400,
            color: "var(--text-primary)",
          }}
        >
          Memory
        </h2>
      </div>

      <div
        style={{ display: "flex", gap: "var(--s3)", marginBottom: "var(--s5)" }}
      >
        <input
          type="text"
          className="input"
          placeholder="Search your knowledge base..."
          style={{ flex: 1 }}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSearch();
          }}
          aria-label="Search memory"
        />
        <Button
          variant="primary"
          onClick={handleSearch}
          loading={searchMutation.isPending}
          disabled={!query.trim()}
        >
          Search
        </Button>
      </div>

      <div
        style={{
          display: "flex",
          gap: "var(--s3)",
          marginBottom: "var(--s4)",
        }}
      >
        {TYPE_FILTERS.map((f) => (
          <button
            key={f.type}
            className={`btn btn-sm${typeFilter === f.type ? " active" : ""}`}
            onClick={() => setTypeFilter(f.type)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div id="memoryResults">
        {results === null ? (
          <EmptyState
            icon="◉"
            title="Search your memory"
            body="Type anything above to semantically search your personal knowledge base."
          />
        ) : results.length === 0 ? (
          <EmptyState
            icon="◉"
            title="No results"
            body={`No memories found for "${query}".`}
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--s3)",
            }}
          >
            {results.map((m) => (
              <MemoryCard key={m.id} memory={m} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MemoryCard({ memory }: { memory: Memory }) {
  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "var(--s4)",
          marginBottom: "var(--s2)",
        }}
      >
        <span className="tag" style={{ fontSize: 11 }}>
          {memory.type}
        </span>
        <time className="text-data" style={{ fontSize: 11 }}>
          {formatRelative(memory.created_at)}
        </time>
      </div>
      <p
        style={{
          color: "var(--text-primary)",
          fontSize: 14,
          lineHeight: 1.6,
          margin: 0,
        }}
      >
        {memory.content}
      </p>
      {memory.tags?.length > 0 ? (
        <div
          style={{
            display: "flex",
            gap: "var(--s2)",
            flexWrap: "wrap",
            marginTop: "var(--s3)",
          }}
        >
          {memory.tags.map((tag) => (
            <span key={tag} className="tag" style={{ fontSize: 11 }}>
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
