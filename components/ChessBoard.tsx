"use client";

import React, { useState, useEffect } from "react";
import { Chessboard } from "react-chessboard";
import type { Arrow, PieceDropHandlerArgs } from "react-chessboard";
import { Chess, type Move } from "chess.js";
import { cn } from "@/lib/utils";

interface ChessBoardProps {
  position?: string;
  onMove?: (fen: string, move: Move) => void;
  className?: string;
  /** UCI move string (e.g. "e2e4" or "g1f3"). Renders a green arrow. */
  bestMove?: string;
  /** Squares from the last move to highlight with an amber overlay. */
  lastMove?: { from: string; to: string };
}

export function ChessBoard({
  position,
  onMove,
  className,
  bestMove,
  lastMove,
}: ChessBoardProps) {
  const [game, setGame] = useState(new Chess(position));
  const [boardWidth, setBoardWidth] = useState(560);

  useEffect(() => {
    if (position) {
      setGame(new Chess(position));
    }
  }, [position]);

  useEffect(() => {
    const handleResize = () => {
      // Account for eval bar (28px) + gap (12px) + sidebar (300px) + margins
      const sidebarW = window.innerWidth >= 1024 ? 300 + 16 + 28 + 12 : 0;
      const maxBoard = window.innerWidth - 32 - sidebarW;
      const width = Math.min(Math.max(maxBoard, 260), 560);
      setBoardWidth(width);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function makeAMove(move: any) {
    const gameCopy = new Chess(game.fen());
    try {
      const result = gameCopy.move(move);
      if (result) {
        setGame(gameCopy);
        onMove?.(gameCopy.fen(), result);
        return result;
      }
    } catch {
      return null;
    }
    return null;
  }

  function onDrop({ sourceSquare, targetSquare }: PieceDropHandlerArgs): boolean {
    if (!targetSquare) return false;
    const move = makeAMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: "q",
    });
    return move !== null;
  }

  // Best-move arrow — Chess.com uses a bright green
  const arrows: Arrow[] = [];
  if (bestMove && bestMove.length >= 4) {
    arrows.push({
      startSquare: bestMove.slice(0, 2),
      endSquare: bestMove.slice(2, 4),
      color: "rgba(129,182,76,0.85)",
    });
  }

  // Last-move square highlighting — warm amber like Chess.com
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (lastMove) {
    const highlight: React.CSSProperties = {
      backgroundColor: "rgba(255,170,0,0.32)",
    };
    squareStyles[lastMove.from] = highlight;
    squareStyles[lastMove.to] = highlight;
  }

  return (
    <div
      className={cn("flex flex-col items-center", className)}
      style={{
        borderRadius: "4px",
        overflow: "hidden",
        boxShadow:
          "0 4px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(61,59,57,0.8)",
      }}
    >
      <div style={{ width: boardWidth }}>
        <Chessboard
          options={{
            position: game.fen(),
            onPieceDrop: onDrop,
            boardStyle: { width: boardWidth, height: boardWidth },
            arrows,
            squareStyles,
          }}
        />
      </div>
    </div>
  );
}
