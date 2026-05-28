"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface EvalBarProps {
  score: number; // centipawns (positive = white advantage, negative = black)
  depth?: number;
  boardHeight?: number;
  className?: string;
}

export function EvalBar({
  score,
  depth,
  boardHeight = 560,
  className,
}: EvalBarProps) {
  const maxEval = 500;
  const normalizedScore = Math.max(Math.min(score, maxEval), -maxEval);

  // percentage of bar that is white (fills from bottom)
  const whitePercent = ((normalizedScore + maxEval) / (maxEval * 2)) * 100;

  const isMate = Math.abs(score) > 10000;
  const isWhiteWinning = score >= 0;
  const isEqual = Math.abs(score) < 15;

  let badgeLabel: string;
  if (isMate) {
    const mateMoves = Math.round(score > 0 ? 100000 - score : -100000 - score);
    badgeLabel = `M${mateMoves}`;
  } else if (isEqual) {
    badgeLabel = "=";
  } else {
    const abs = (Math.abs(score) / 100).toFixed(1);
    badgeLabel = isWhiteWinning ? `+${abs}` : `−${abs}`;
  }

  const badgeTopPercent = 100 - whitePercent;

  return (
    <div className={cn("flex flex-col items-center gap-1.5 shrink-0", className)}>
      {/* Bar + badge wrapper */}
      <div
        className="relative"
        style={{ width: "22px", height: `${boardHeight}px` }}
      >
        {/* Track */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            background: "#312e2b",
            border: "1px solid #3d3b39",
            borderRadius: "4px",
          }}
        >
          {/* White fill — from bottom */}
          <div
            className="absolute bottom-0 left-0 w-full transition-all duration-500 ease-in-out"
            style={{
              height: `${whitePercent}%`,
              background: "linear-gradient(to top, #f0d9b5, #e8d0a4)",
            }}
          />
        </div>

        {/* Score pill — floats at the boundary */}
        <div
          className="absolute -translate-y-1/2 z-10 pointer-events-none"
          style={{
            top: `${Math.max(6, Math.min(94, badgeTopPercent))}%`,
            left: "calc(100% + 5px)",
          }}
        >
          <span
            className={cn(
              "inline-flex items-center justify-center rounded px-1.5 py-0.5",
              "text-[9px] font-bold leading-none whitespace-nowrap tabular-nums",
              "shadow-md",
            )}
            style={
              isWhiteWinning
                ? {
                    background: "#f0d9b5",
                    color: "#1a1a1a",
                    border: "1px solid #e0c98a",
                  }
                : {
                    background: "#312e2b",
                    color: "#e8e8e8",
                    border: "1px solid #3d3b39",
                  }
            }
          >
            {badgeLabel}
          </span>
        </div>
      </div>

      {/* Depth label */}
      {depth !== undefined && (
        <span
          className="text-[9px] font-mono"
          style={{ color: "#888580" }}
        >
          d{depth}
        </span>
      )}
    </div>
  );
}
