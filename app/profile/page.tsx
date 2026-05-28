"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Clock3,
  Swords,
  Trash2,
  User,
} from "lucide-react";
import {
  deleteAnalysisHistoryEntry,
  getAnalysisHistory,
  setSelectedAnalysisEntry,
  type AnalysisHistoryEntry,
} from "@/lib/analysis-history";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StatPill({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      className="rounded-xl px-3 py-2"
      style={{ background: "#242424", border: "1px solid #3d3b39" }}
    >
      <div className="text-[11px] uppercase tracking-wider" style={{ color: "#888580" }}>
        {label}
      </div>
      <div className="mt-1 text-lg font-bold" style={{ color: "#e8e8e8" }}>
        {value}
      </div>
    </div>
  );
}

function HistoryCard({
  entry,
  onOpen,
  onDelete,
}: {
  entry: AnalysisHistoryEntry;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const mistakes =
    entry.summary.counts.Blunder +
    entry.summary.counts.Mistake +
    entry.summary.counts.Inaccuracy;

  return (
    <article
      className="rounded-2xl p-5 space-y-4"
      style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs" style={{ color: "#888580" }}>
            <Clock3 className="h-3.5 w-3.5" />
            <span>{formatDate(entry.createdAt)}</span>
          </div>

          <h2 className="text-xl font-bold leading-tight" style={{ color: "#e8e8e8" }}>
            {entry.whitePlayer} <span style={{ color: "#81b64c" }}>vs</span> {entry.blackPlayer}
          </h2>

          <p className="text-sm leading-relaxed max-w-2xl" style={{ color: "#888580" }}>
            {entry.summary.summaryText}
          </p>
        </div>

        <div className="shrink-0 rounded-2xl px-4 py-3 text-center" style={{ background: "#242424", border: "1px solid #3d3b39" }}>
          <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: "#888580" }}>
            Accuracy
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums" style={{ color: "#81b64c" }}>
            {entry.summary.overallAccuracy}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatPill label="Moves" value={entry.summary.totalMoves} />
        <StatPill label="Mistakes" value={mistakes} />
        <StatPill label="Blunders" value={entry.summary.counts.Blunder} />
        <StatPill label="Phase" value={entry.summary.mostErrorPhase} />
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onOpen(entry.id)}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
          style={{ background: "#81b64c", color: "#1a1a1a" }}
          onMouseEnter={(event) => {
            event.currentTarget.style.background = "#629432";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.background = "#81b64c";
          }}
        >
          Open analysis
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(entry.id)}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
          style={{ background: "#242424", color: "#e8e8e8", border: "1px solid #3d3b39" }}
          onMouseEnter={(event) => {
            event.currentTarget.style.background = "#343434";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.background = "#242424";
          }}
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </button>
      </div>
    </article>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [entries, setEntries] = useState<AnalysisHistoryEntry[]>([]);

  useEffect(() => {
    setEntries(getAnalysisHistory());
  }, []);

  const overview = useMemo(() => {
    if (entries.length === 0) {
      return {
        totalAnalyses: 0,
        averageAccuracy: 0,
        totalBlunders: 0,
      };
    }

    const totalAccuracy = entries.reduce(
      (sum, entry) => sum + entry.summary.overallAccuracy,
      0,
    );
    const totalBlunders = entries.reduce(
      (sum, entry) => sum + entry.summary.counts.Blunder,
      0,
    );

    return {
      totalAnalyses: entries.length,
      averageAccuracy: Math.round(totalAccuracy / entries.length),
      totalBlunders,
    };
  }, [entries]);

  const handleOpen = (id: string) => {
    setSelectedAnalysisEntry(id);
    router.push("/");
  };

  const handleDelete = (id: string) => {
    deleteAnalysisHistoryEntry(id);
    setEntries(getAnalysisHistory());
  };

  return (
    <main className="min-h-screen" style={{ background: "#1a1a1a", color: "#e8e8e8" }}>
      <div className="mx-auto flex min-h-screen w-full max-w-[1100px] flex-col px-4 py-5 sm:px-6">
        <header
          className="flex flex-col gap-4 rounded-2xl px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em]" style={{ color: "#888580" }}>
              <User className="h-3.5 w-3.5" />
              Profile
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">Analysis History</h1>
            <p className="text-sm sm:text-base" style={{ color: "#888580" }}>
              Reopen previous reports and keep track of how your reviews are going.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
            style={{ background: "#242424", color: "#e8e8e8", border: "1px solid #3d3b39" }}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to analyzer
          </Link>
        </header>

        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl p-4" style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}>
            <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#888580" }}>
              <BarChart3 className="h-4 w-4" />
              Total analyses
            </div>
            <div className="mt-3 text-3xl font-bold">{overview.totalAnalyses}</div>
          </div>

          <div className="rounded-2xl p-4" style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}>
            <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#888580" }}>
              <Swords className="h-4 w-4" />
              Average accuracy
            </div>
            <div className="mt-3 text-3xl font-bold">{overview.averageAccuracy}</div>
          </div>

          <div className="rounded-2xl p-4" style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}>
            <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#888580" }}>
              <Trash2 className="h-4 w-4" />
              Total blunders found
            </div>
            <div className="mt-3 text-3xl font-bold">{overview.totalBlunders}</div>
          </div>
        </section>

        <section className="mt-5 flex-1 space-y-4 pb-8">
          {entries.length === 0 ? (
            <div
              className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl px-6 text-center"
              style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}
            >
              <div
                className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl"
                style={{ background: "#242424", border: "1px solid #3d3b39" }}
              >
                <BarChart3 className="h-8 w-8" style={{ color: "#81b64c" }} />
              </div>
              <h2 className="text-xl font-bold">No saved analyses yet</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: "#888580" }}>
                Run an analysis on the main page and it will appear here automatically.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
                style={{ background: "#81b64c", color: "#1a1a1a" }}
              >
                Start analyzing
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            entries.map((entry) => (
              <HistoryCard
                key={entry.id}
                entry={entry}
                onOpen={handleOpen}
                onDelete={handleDelete}
              />
            ))
          )}
        </section>
      </div>
    </main>
  );
}
