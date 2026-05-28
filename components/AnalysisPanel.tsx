"use client";

import React, { useState } from "react";
import { Brain, ArrowRight, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { MoveAnalysis } from "@/engine/analyzeMove";
import { explainMistake } from "@/ai/explainMistake";

interface AnalysisPanelProps {
  analysis: MoveAnalysis | null;
  className?: string;
}

const CLASSIFICATION_BADGE: Record<
  string,
  { symbol: string; label: string; bg: string; border: string; text: string }
> = {
  Best: {
    symbol: "!!",
    label: "Best",
    bg: "rgba(130,202,69,0.14)",
    border: "rgba(130,202,69,0.35)",
    text: "#82ca45",
  },
  Good: {
    symbol: "!",
    label: "Good",
    bg: "rgba(91,164,207,0.14)",
    border: "rgba(91,164,207,0.35)",
    text: "#5ba4cf",
  },
  Inaccuracy: {
    symbol: "?!",
    label: "Inaccuracy",
    bg: "rgba(240,192,64,0.14)",
    border: "rgba(240,192,64,0.35)",
    text: "#f0c040",
  },
  Mistake: {
    symbol: "?",
    label: "Mistake",
    bg: "rgba(229,140,58,0.14)",
    border: "rgba(229,140,58,0.35)",
    text: "#e58c3a",
  },
  Blunder: {
    symbol: "??",
    label: "Blunder",
    bg: "rgba(224,82,82,0.14)",
    border: "rgba(224,82,82,0.35)",
    text: "#e05252",
  },
  Book: {
    symbol: "B",
    label: "Book",
    bg: "rgba(136,133,128,0.14)",
    border: "rgba(136,133,128,0.30)",
    text: "#888580",
  },
};

const MAX_CP_DISPLAY = 300;

export function AnalysisPanel({ analysis, className }: AnalysisPanelProps) {
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastFen, setLastFen] = useState<string | null>(null);

  if (!analysis) return null;

  if (lastFen !== analysis.fenAfter) {
    setExplanation(null);
    setLastFen(analysis.fenAfter);
  }

  const handleExplain = async () => {
    setIsLoading(true);
    const text = await explainMistake(analysis);
    setExplanation(text);
    setIsLoading(false);
  };

  const needsExplanation = ["Inaccuracy", "Mistake", "Blunder"].includes(
    analysis.classification,
  );

  const badge = CLASSIFICATION_BADGE[analysis.classification];

  const cpLoss = Math.abs(analysis.scoreBefore - analysis.scoreAfter);
  const cpBarPercent = Math.min(cpLoss / MAX_CP_DISPLAY, 1) * 100;

  const fmtScore = (cp: number) => {
    if (Math.abs(cp) > 10000) {
      const m = Math.round(cp > 0 ? 100000 - cp : -100000 - cp);
      return `M${m}`;
    }
    const val = (cp / 100).toFixed(1);
    return cp >= 0 ? `+${val}` : `−${Math.abs(parseFloat(val)).toFixed(1)}`;
  };

  const cpBarColor =
    cpLoss >= 250 ? "#e05252" : cpLoss >= 100 ? "#e58c3a" : "#f0c040";

  return (
    <div className={cn("space-y-4", className)}>
      {/* ── Move header ─────────────────────────────────── */}
      <div className="flex items-baseline gap-3">
        <span
          className="text-2xl font-bold font-mono"
          style={{ color: "#e8e8e8" }}
        >
          {analysis.move}
        </span>
        {badge && (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
            style={{
              background: badge.bg,
              borderColor: badge.border,
              color: badge.text,
            }}
          >
            <span>{badge.symbol}</span>
            <span>{badge.label}</span>
          </span>
        )}
      </div>

      {/* ── Score: before → after ─────────────────────── */}
      <div
        className="flex items-center gap-3 p-3 rounded-lg"
        style={{ background: "rgba(0,0,0,0.25)", border: "1px solid #3d3b39" }}
      >
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-[9px] uppercase tracking-wider font-semibold" style={{ color: "#888580" }}>
            Before
          </span>
          <span className="font-mono font-bold text-sm tabular-nums" style={{ color: "#e8e8e8" }}>
            {fmtScore(analysis.scoreBefore)}
          </span>
        </div>

        <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: "#555250" }} />

        <div className="flex flex-col items-center gap-0.5">
          <span className="text-[9px] uppercase tracking-wider font-semibold" style={{ color: "#888580" }}>
            After
          </span>
          <span className="font-mono font-bold text-sm tabular-nums" style={{ color: "#e8e8e8" }}>
            {fmtScore(analysis.scoreAfter)}
          </span>
        </div>

        {/* Best move hint */}
        {analysis.bestMove && analysis.bestMove !== analysis.move && (
          <div className="ml-auto flex flex-col items-end gap-0.5">
            <span className="text-[9px] uppercase tracking-wider font-semibold" style={{ color: "#888580" }}>
              Best
            </span>
            <span className="font-mono font-bold text-sm tabular-nums" style={{ color: "#82ca45" }}>
              {analysis.bestMove}
            </span>
          </div>
        )}
      </div>

      {/* ── Centipawn-loss bar ───────────────────────── */}
      {cpLoss > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: "#888580" }}>Centipawn loss</span>
            <span
              className="text-xs font-mono font-semibold tabular-nums"
              style={{ color: cpBarColor }}
            >
              −{cpLoss}
            </span>
          </div>
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{ background: "#1a1a1a" }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${cpBarPercent}%`, background: cpBarColor }}
            />
          </div>
        </div>
      )}

      {/* ── Explain button ───────────────────────────── */}
      {needsExplanation && !explanation && (
        <button
          onClick={handleExplain}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 disabled:opacity-50"
          style={{
            background: "rgba(167,139,250,0.12)",
            border: "1px solid rgba(167,139,250,0.30)",
            color: "#a78bfa",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(167,139,250,0.20)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(167,139,250,0.12)";
          }}
        >
          {isLoading ? (
            <>
              <span className="inline-block h-4 w-4 border-2 border-[#a78bfa] border-t-transparent rounded-full animate-spin" />
              Thinking…
            </>
          ) : (
            <>
              <Brain className="h-4 w-4 shrink-0" />
              Explain this Move
            </>
          )}
        </button>
      )}

      {/* ── AI explanation ───────────────────────────── */}
      {explanation && (
        <div
          className="rounded-lg p-3.5 space-y-2"
          style={{
            background: "rgba(167,139,250,0.09)",
            border: "1px solid rgba(167,139,250,0.25)",
          }}
        >
          <div className="flex items-center gap-2 text-xs font-bold" style={{ color: "#a78bfa" }}>
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            AI Coach
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "#c8c6c4" }}>
            {explanation}
          </p>
        </div>
      )}
    </div>
  );
}
