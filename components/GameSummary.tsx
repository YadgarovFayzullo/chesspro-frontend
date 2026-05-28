"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { MoveAnalysis } from "@/engine/analyzeMove";
import { getAnalysisSummaryStats } from "@/lib/analysis-summary";

interface GameSummaryProps {
  analyses: Record<number, MoveAnalysis>;
  history: string[];
  className?: string;
}

function AccuracyRing({
  value,
  color,
  label,
}: {
  value: number;
  color: string;
  label: string;
}) {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const filled = circ * (value / 100);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative w-16 h-16">
        <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
          {/* Track */}
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="#3d3b39"
            strokeWidth="6"
          />
          {/* Fill */}
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circ}`}
            style={{ transition: "stroke-dasharray 0.6s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold tabular-nums" style={{ color }}>
            {value}
          </span>
        </div>
      </div>
      <span className="text-xs font-medium" style={{ color: "#888580" }}>
        {label}
      </span>
    </div>
  );
}

const BREAKDOWN_ITEMS = [
  { key: "Best", symbol: "!!", color: "#82ca45" },
  { key: "Good", symbol: "!", color: "#5ba4cf" },
  { key: "Inaccuracy", symbol: "?!", color: "#f0c040" },
  { key: "Mistake", symbol: "?", color: "#e58c3a" },
  { key: "Blunder", symbol: "??", color: "#e05252" },
] as const;

export function GameSummary({
  analyses,
  history,
  className,
}: GameSummaryProps) {
  const { counts, overallAccuracy, whiteAccuracy, blackAccuracy, summaryText } =
    getAnalysisSummaryStats(analyses, history);

  const overallColor =
    overallAccuracy >= 80
      ? "#82ca45"
      : overallAccuracy >= 60
        ? "#f0c040"
        : "#e05252";

  return (
    <div
      className={cn("rounded-xl p-5 space-y-5 animate-slide-up", className)}
      style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}
    >
      {/* Header */}
      <div className="flex items-center gap-2">
        <span className="text-base font-bold" style={{ color: "#e8e8e8" }}>
          Game Report
        </span>
        <div className="flex-1 h-px" style={{ background: "#3d3b39" }} />
      </div>

      {/* Accuracy rings */}
      <div className="flex items-center justify-around">
        <AccuracyRing
          value={blackAccuracy}
          color={
            blackAccuracy >= 80
              ? "#82ca45"
              : blackAccuracy >= 60
                ? "#f0c040"
                : "#e05252"
          }
          label="Black"
        />
        <div className="flex flex-col items-center gap-1">
          <span
            className="text-[10px] uppercase tracking-widest font-semibold"
            style={{ color: "#888580" }}
          >
            Overall
          </span>
          <span
            className="text-4xl font-bold tabular-nums"
            style={{ color: overallColor }}
          >
            {overallAccuracy}
          </span>
          <span className="text-xs" style={{ color: "#888580" }}>
            accuracy
          </span>
        </div>
        <AccuracyRing
          value={whiteAccuracy}
          color={
            whiteAccuracy >= 80
              ? "#82ca45"
              : whiteAccuracy >= 60
                ? "#f0c040"
                : "#e05252"
          }
          label="White"
        />
      </div>

      {/* Classification breakdown */}
      <div
        className="grid grid-cols-5 gap-1 pt-4"
        style={{ borderTop: "1px solid #3d3b39" }}
      >
        {BREAKDOWN_ITEMS.map(({ key, symbol, color }) => (
          <div key={key} className="flex flex-col items-center gap-1">
            <span className="text-sm font-bold leading-none" style={{ color }}>
              {symbol}
            </span>
            <span
              className="text-base font-bold tabular-nums"
              style={{ color: "#e8e8e8" }}
            >
              {counts[key]}
            </span>
            <span
              className="text-[10px] leading-none text-center"
              style={{ color: "#888580" }}
            >
              {key}
            </span>
          </div>
        ))}
      </div>

      {/* Summary text */}
      <p
        className="text-sm leading-relaxed pt-1"
        style={{
          color: "#888580",
          borderTop: "1px solid #3d3b39",
          paddingTop: "1rem",
        }}
      >
        {summaryText}
      </p>
    </div>
  );
}
