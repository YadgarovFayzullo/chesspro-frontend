"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { MoveAnalysis } from "@/engine/analyzeMove";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

interface MoveListProps {
  history: string[];
  currentMoveIndex: number;
  onMoveSelect: (index: number) => void;
  analyses?: Record<number, MoveAnalysis>;
  className?: string;
}

/** Classification → { symbol, color } */
const CLASSIFICATION_SYMBOL: Record<
  string,
  { symbol: string; color: string }
> = {
  Best:       { symbol: "!!", color: "#82ca45" },
  Good:       { symbol: "!",  color: "#5ba4cf" },
  Inaccuracy: { symbol: "?!", color: "#f0c040" },
  Mistake:    { symbol: "?",  color: "#e58c3a" },
  Blunder:    { symbol: "??", color: "#e05252" },
};

interface MoveCellProps {
  move: string;
  index: number;
  currentMoveIndex: number;
  analysis: MoveAnalysis | undefined;
  onMoveSelect: (index: number) => void;
}

function MoveCell({
  move,
  index,
  currentMoveIndex,
  analysis,
  onMoveSelect,
}: MoveCellProps) {
  const isActive = currentMoveIndex === index;
  const sym = analysis ? CLASSIFICATION_SYMBOL[analysis.classification] : null;

  return (
    <button
      onClick={() => onMoveSelect(index)}
      className={cn(
        "px-2 py-1.5 rounded text-sm font-mono text-left transition-all duration-150 w-full",
      )}
      style={
        isActive
          ? {
              background: "rgba(129,182,76,0.18)",
              color: "#81b64c",
              fontWeight: 700,
              borderLeft: "2px solid #81b64c",
            }
          : {
              color: "#c8c6c4",
              borderLeft: "2px solid transparent",
            }
      }
      onMouseEnter={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = "rgba(255,255,255,0.05)";
          e.currentTarget.style.color = "#e8e8e8";
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = "#c8c6c4";
        }
      }}
    >
      {move}
      {sym && (
        <sup
          className="ml-0.5 text-[10px] font-bold not-italic"
          style={{ color: sym.color }}
        >
          {sym.symbol}
        </sup>
      )}
    </button>
  );
}

function NavBtn({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="p-1.5 rounded-md transition-colors disabled:opacity-25"
      style={{ color: "#888580" }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.color = "#e8e8e8";
          e.currentTarget.style.background = "#3d3b39";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = "#888580";
        e.currentTarget.style.background = "transparent";
      }}
    >
      {children}
    </button>
  );
}

export function MoveList({
  history,
  currentMoveIndex,
  onMoveSelect,
  analyses,
  className,
}: MoveListProps) {
  const pairs: [string, string | undefined][] = [];
  for (let i = 0; i < history.length; i += 2) {
    pairs.push([history[i], history[i + 1]]);
  }

  const atStart = currentMoveIndex === -1;
  const atEnd = currentMoveIndex === history.length - 1;

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Navigation header */}
      <div
        className="flex items-center justify-between px-3 py-2 shrink-0"
        style={{ borderBottom: "1px solid #3d3b39" }}
      >
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#888580" }}>
          {history.length} moves
        </span>
        <div className="flex gap-0.5">
          <NavBtn onClick={() => onMoveSelect(-1)} disabled={atStart} label="Go to start">
            <ChevronsLeft className="h-3.5 w-3.5" />
          </NavBtn>
          <NavBtn onClick={() => onMoveSelect(currentMoveIndex - 1)} disabled={atStart} label="Previous move">
            <ChevronLeft className="h-3.5 w-3.5" />
          </NavBtn>
          <NavBtn onClick={() => onMoveSelect(currentMoveIndex + 1)} disabled={atEnd} label="Next move">
            <ChevronRight className="h-3.5 w-3.5" />
          </NavBtn>
          <NavBtn onClick={() => onMoveSelect(history.length - 1)} disabled={atEnd} label="Go to end">
            <ChevronsRight className="h-3.5 w-3.5" />
          </NavBtn>
        </div>
      </div>

      {/* Move grid */}
      <div className="flex-1 overflow-y-auto p-2">
        {pairs.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <span className="text-xs" style={{ color: "#888580" }}>No moves yet</span>
          </div>
        ) : (
          <div className="grid grid-cols-[28px_1fr_1fr] gap-y-0.5">
            {pairs.map(([white, black], i) => (
              <React.Fragment key={i}>
                {/* Move number */}
                <div
                  className="flex items-center justify-end pr-2 text-xs font-mono select-none"
                  style={{ color: "#555250" }}
                >
                  {i + 1}.
                </div>

                {/* White */}
                <MoveCell
                  move={white}
                  index={i * 2}
                  currentMoveIndex={currentMoveIndex}
                  analysis={analyses?.[i * 2]}
                  onMoveSelect={onMoveSelect}
                />

                {/* Black */}
                {black !== undefined ? (
                  <MoveCell
                    move={black}
                    index={i * 2 + 1}
                    currentMoveIndex={currentMoveIndex}
                    analysis={analyses?.[i * 2 + 1]}
                    onMoveSelect={onMoveSelect}
                  />
                ) : (
                  <div />
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
