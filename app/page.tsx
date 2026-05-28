"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChessBoard } from "@/components/ChessBoard";
import { ImportGame } from "@/components/ImportGame";
import { MoveList } from "@/components/MoveList";
import { EvalBar } from "@/components/EvalBar";
import { AnalysisPanel } from "@/components/AnalysisPanel";
import { GameSummary } from "@/components/GameSummary";
import { Chess } from "chess.js";
import { parsePgn, buildGameFromParseTree } from "@/lib/chess";
import { StockfishEngine, type EngineResult } from "@/engine/stockfish";
import { MoveAnalysis, classifyMove } from "@/engine/analyzeMove";
import {
  consumeSelectedAnalysisEntryId,
  createAnalysisHistoryEntry,
  getAnalysisHistoryEntry,
  type AnalysisHistoryEntry,
  saveAnalysisHistoryEntry,
} from "@/lib/analysis-history";
import {
  Search,
  RotateCcw,
  Cpu,
  ChevronLeft,
  ChevronRight,
  User,
} from "lucide-react";

// ── Navbar ────────────────────────────────────────────────────────────────────

function Navbar({
  hasGame,
  onReset,
}: {
  hasGame: boolean;
  onReset: () => void;
}) {
  return (
    <nav
      id="main-navbar"
      style={{ background: "#1a1a1a", borderBottom: "1px solid #3d3b39" }}
      className="h-14 flex items-center px-5 gap-4 sticky top-0 z-50"
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <span
          className="text-2xl leading-none select-none"
          style={{ filter: "drop-shadow(0 0 6px rgba(129,182,76,0.5))" }}
        >
          ♟
        </span>
        <span
          className="font-bold text-lg tracking-tight"
          style={{ color: "#e8e8e8" }}
        >
          Chess<span style={{ color: "#81b64c" }}>Pro</span>
          <span
            style={{ color: "#888580", fontWeight: 400, fontSize: "0.85rem" }}
          >
            {" "}
            AI
          </span>
        </span>
      </div>

      <div className="flex-1" />

      {/* Engine badge */}
      <div
        className="hidden sm:flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full"
        style={{
          color: "#888580",
          background: "#2c2c2c",
          border: "1px solid #3d3b39",
        }}
      >
        <Cpu className="h-3 w-3" style={{ color: "#81b64c" }} />
        Stockfish 16
      </div>

      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors"
        style={{
          background: "#2c2c2c",
          color: "#e8e8e8",
          border: "1px solid #3d3b39",
        }}
      >
        <User className="h-3.5 w-3.5" style={{ color: "#81b64c" }} />
        Profile
      </Link>

      {/* New game */}
      {hasGame && (
        <button
          id="new-game-btn"
          onClick={onReset}
          className="flex items-center gap-1.5 text-sm font-semibold px-4 py-1.5 rounded-full transition-all duration-200"
          style={{
            background: "#81b64c",
            color: "#1a1a1a",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "#629432")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "#81b64c")}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New Game
        </button>
      )}
    </nav>
  );
}

// ── Player info bar ────────────────────────────────────────────────────────────

function PlayerBar({
  color,
  label,
}: {
  color: "white" | "black";
  label: string;
}) {
  const isWhite = color === "white";
  return (
    <div className="flex items-center gap-3 py-1.5">
      <div
        className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-bold shrink-0"
        style={{
          background: isWhite ? "#f0d9b5" : "#312e2b",
          color: isWhite ? "#312e2b" : "#f0d9b5",
          borderColor: "#3d3b39",
        }}
      >
        {label[0]?.toUpperCase() ?? "?"}
      </div>
      <span className="text-sm font-semibold" style={{ color: "#e8e8e8" }}>
        {label}
      </span>
    </div>
  );
}

// ── Nav icon button ────────────────────────────────────────────────────────────

function NavIconBtn({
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
      className="p-1.5 rounded-lg transition-colors duration-150 disabled:opacity-25"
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

// ── Double-arrow SVG icons ─────────────────────────────────────────────────────

const FirstIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M11 19l-7-7 7-7M18 19l-7-7 7-7"
    />
  </svg>
);

const LastIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M13 5l7 7-7 7M6 5l7 7-7 7"
    />
  </svg>
);

// ── Feature pill ───────────────────────────────────────────────────────────────

function FeaturePill({ icon, label }: { icon: string; label: string }) {
  return (
    <span
      className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full"
      style={{
        color: "#888580",
        background: "#2c2c2c",
        border: "1px solid #3d3b39",
      }}
    >
      <span>{icon}</span>
      {label}
    </span>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function Home() {
  const [pgn, setPgn] = useState<string>("");
  const [game, setGame] = useState(new Chess());
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1);
  const [history, setHistory] = useState<string[]>([]);
  const [verboseHistory, setVerboseHistory] = useState<
    { from: string; to: string }[]
  >([]);
  const [allFens, setAllFens] = useState<string[]>([]);

  const engineRef = useRef<StockfishEngine | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [evalResult, setEvalResult] = useState<EngineResult | null>(null);

  const [moveAnalyses, setMoveAnalyses] = useState<
    Record<number, MoveAnalysis>
  >({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);

  const [activeTab, setActiveTab] = useState<"moves" | "analysis">("moves");

  const resetGame = useCallback(() => {
    setPgn("");
    setGame(new Chess());
    setCurrentMoveIndex(-1);
    setHistory([]);
    setVerboseHistory([]);
    setAllFens([]);
    setEvalResult(null);
    setMoveAnalyses({});
    setIsAnalyzing(false);
    setAnalysisProgress(0);
    setActiveTab("moves");
  }, []);

  const restoreSavedAnalysis = useCallback((entry: AnalysisHistoryEntry) => {
    const restoredFen =
      entry.allFens[entry.currentMoveIndex + 1] ??
      entry.allFens[entry.allFens.length - 1] ??
      new Chess().fen();

    setPgn(entry.pgn);
    setGame(new Chess(restoredFen));
    setCurrentMoveIndex(entry.currentMoveIndex);
    setHistory(entry.history);
    setVerboseHistory(entry.verboseHistory);
    setAllFens(entry.allFens);
    setEvalResult(null);
    setMoveAnalyses(entry.moveAnalyses);
    setIsAnalyzing(false);
    setAnalysisProgress(100);
    setActiveTab("analysis");
  }, []);

  // Initialize Stockfish
  useEffect(() => {
    if (!engineRef.current) {
      engineRef.current = new StockfishEngine();
      setEngineReady(true);
    }
    return () => {
      engineRef.current?.terminate();
      engineRef.current = null;
    };
  }, []);

  // Live eval
  useEffect(() => {
    if (engineReady && engineRef.current) {
      engineRef.current.analyze(game.fen(), 16, (result) => {
        setEvalResult(result);
      });
    }
  }, [game, engineReady]);

  useEffect(() => {
    const selectedAnalysisId = consumeSelectedAnalysisEntryId();
    if (!selectedAnalysisId) return;

    const savedEntry = getAnalysisHistoryEntry(selectedAnalysisId);
    if (savedEntry) {
      restoreSavedAnalysis(savedEntry);
    }
  }, [restoreSavedAnalysis]);

  const handleImportPgn = (newPgn: string) => {
    try {
      const tree = parsePgn(newPgn);
      const newGame = buildGameFromParseTree(tree);

      const moveHistory = newGame.history();
      const verboseMoves = newGame.history({ verbose: true }) as {
        from: string;
        to: string;
      }[];

      const navGame = new Chess();
      const fens = [navGame.fen()];
      for (const move of moveHistory) {
        navGame.move(move);
        fens.push(navGame.fen());
      }

      setPgn(newPgn);
      setGame(new Chess(fens[fens.length - 1]));
      setHistory(moveHistory);
      setVerboseHistory(verboseMoves);
      setAllFens(fens);
      setCurrentMoveIndex(moveHistory.length - 1);
      setMoveAnalyses({});
      setEvalResult(null);
      setIsAnalyzing(false);
      setAnalysisProgress(0);
      setActiveTab("moves");
    } catch (e) {
      console.error("Failed to parse PGN", e);
      alert(
        "Could not parse this PGN. Make sure it's a valid chess game in PGN format.",
      );
    }
  };

  const runFullAnalysis = async () => {
    if (!engineRef.current || allFens.length < 2) return;

    setIsAnalyzing(true);
    setAnalysisProgress(0);

    const evals: number[] = [];
    const bestMoves: string[] = [];

    for (let i = 0; i < allFens.length; i++) {
      setAnalysisProgress(Math.round((i / allFens.length) * 100));
      const res = await engineRef.current.analyzeAsync(allFens[i], 16);
      evals.push(res.score);
      bestMoves.push(res.bestMove);
    }

    const results: Record<number, MoveAnalysis> = {};
    for (let i = 0; i < history.length; i++) {
      const sideToMove = i % 2 === 0 ? "w" : "b";
      results[i] = {
        move: history[i],
        fenBefore: allFens[i],
        fenAfter: allFens[i + 1],
        scoreBefore: evals[i],
        scoreAfter: evals[i + 1],
        classification: classifyMove(evals[i], evals[i + 1], sideToMove),
        bestMove: bestMoves[i],
      };
    }

    if (pgn.trim()) {
      const savedEntry = createAnalysisHistoryEntry({
        pgn,
        whitePlayer,
        blackPlayer,
        history,
        verboseHistory,
        allFens,
        currentMoveIndex,
        moveAnalyses: results,
      });
      saveAnalysisHistoryEntry(savedEntry);
    }

    setMoveAnalyses(results);
    setIsAnalyzing(false);
    setAnalysisProgress(100);
    setActiveTab("analysis");
  };

  const handleMoveSelect = (index: number) => {
    if (index < -1 || index >= history.length) return;
    setCurrentMoveIndex(index);
    setGame(new Chess(allFens[index + 1]));
  };

  const handleOnMove = (fen: string, _move: { from: string; to: string }) => {
    const newGame = new Chess(fen);
    const newHistory = newGame.history();
    const newVerbose = newGame.history({ verbose: true }) as {
      from: string;
      to: string;
    }[];

    const navGame = new Chess();
    const fens = [navGame.fen()];
    for (const m of newHistory) {
      navGame.move(m);
      fens.push(navGame.fen());
    }

    setGame(newGame);
    setHistory(newHistory);
    setVerboseHistory(newVerbose);
    setAllFens(fens);
    setCurrentMoveIndex(newHistory.length - 1);
    setMoveAnalyses({});
    setActiveTab("moves");
  };

  const analysisComplete =
    Object.keys(moveAnalyses).length > 0 &&
    Object.keys(moveAnalyses).length === history.length;

  const lastMove =
    currentMoveIndex >= 0 ? verboseHistory[currentMoveIndex] : undefined;

  const whitePlayer = pgn.match(/\[White "([^"]+)"\]/)?.[1] ?? "White";
  const blackPlayer = pgn.match(/\[Black "([^"]+)"\]/)?.[1] ?? "Black";

  const atStart = currentMoveIndex === -1;
  const atEnd = currentMoveIndex === history.length - 1;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "#1a1a1a" }}
    >
      <Navbar hasGame={!!pgn} onReset={resetGame} />

      {!pgn ? (
        /* ── Hero / Landing ─────────────────────────────────────────── */
        <main
          id="landing-main"
          className="flex-1 flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden animate-fade-in"
        >
          {/* Subtle chessboard grid background */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                "repeating-conic-gradient(rgba(129,182,76,0.04) 0% 25%, transparent 0% 50%)",
              backgroundSize: "48px 48px",
            }}
          />

          <div className="relative flex flex-col items-center gap-8 max-w-lg w-full">
            {/* Logo icon */}
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center"
              style={{
                background: "#2c2c2c",
                border: "1px solid #3d3b39",
                boxShadow:
                  "0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(129,182,76,0.1)",
              }}
            >
              <span
                className="text-5xl leading-none select-none"
                style={{
                  filter: "drop-shadow(0 2px 8px rgba(129,182,76,0.3))",
                }}
              >
                ♞
              </span>
            </div>

            {/* Heading */}
            <div className="text-center space-y-3">
              <h1
                className="text-[clamp(1.25rem,6vw,3rem)] font-bold tracking-tight leading-tight whitespace-nowrap"
                style={{ color: "#e8e8e8" }}
              >
                Analyze Your{" "}
                <span style={{ color: "#81b64c" }}>Chess Games</span>
              </h1>
              <p
                className="text-base sm:text-lg leading-relaxed max mx-auto"
                style={{ color: "#888580" }}
              >
                Powered by Stockfish 16 with AI explanations. Find blunders,
                understand mistakes, and improve your game.
              </p>
            </div>

            {/* Import card */}
            <div
              className="w-full animate-slide-up"
              style={{ animationDelay: "0.12s" }}
            >
              <ImportGame onImportPgn={handleImportPgn} />
            </div>

            {/* Feature pills */}
            <div
              className="flex flex-wrap gap-2 justify-center animate-slide-up"
              style={{ animationDelay: "0.22s" }}
            >
              <FeaturePill icon="⚡" label="Stockfish Engine" />
              <FeaturePill icon="🧠" label="AI Explanations" />
              <FeaturePill icon="📊" label="Game Report" />
              <FeaturePill icon="🆓" label="Completely Free" />
            </div>
          </div>
        </main>
      ) : (
        /* ── Analysis View ─────────────────────────────────────────── */
        <main
          id="analysis-main"
          className="flex-1 flex flex-col lg:flex-row gap-0 w-full max-w-[1240px] mx-auto px-3 sm:px-5 py-5 animate-fade-in"
        >
          {/* ── Board column ─────────────────────────────────────────── */}
          <div className="flex-1 flex flex-col items-center min-w-0">
            {/* Black player */}
            <div className="w-full max-w-[600px]">
              <PlayerBar color="black" label={blackPlayer} />
            </div>

            {/* Eval bar + Board */}
            <div className="flex gap-3 items-start w-full max-w-[600px]">
              <EvalBar
                score={evalResult?.score ?? 0}
                depth={evalResult?.depth}
              />
              <div className="flex-1 min-w-0">
                <ChessBoard
                  position={game.fen()}
                  onMove={handleOnMove}
                  bestMove={evalResult?.bestMove}
                  lastMove={lastMove}
                />
              </div>
            </div>

            {/* White player */}
            <div className="w-full max-w-[600px]">
              <PlayerBar color="white" label={whitePlayer} />
            </div>

            {/* Board navigation controls */}
            <div
              className="w-full max-w-[600px] flex items-center gap-1 px-3 py-2 rounded-xl mt-2"
              style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}
            >
              <NavIconBtn
                onClick={() => handleMoveSelect(-1)}
                disabled={atStart}
                label="First move"
              >
                <FirstIcon />
              </NavIconBtn>
              <NavIconBtn
                onClick={() => handleMoveSelect(currentMoveIndex - 1)}
                disabled={atStart}
                label="Previous move"
              >
                <ChevronLeft className="h-4 w-4" />
              </NavIconBtn>
              <NavIconBtn
                onClick={() => handleMoveSelect(currentMoveIndex + 1)}
                disabled={atEnd}
                label="Next move"
              >
                <ChevronRight className="h-4 w-4" />
              </NavIconBtn>
              <NavIconBtn
                onClick={() => handleMoveSelect(history.length - 1)}
                disabled={atEnd}
                label="Last move"
              >
                <LastIcon />
              </NavIconBtn>

              <div className="flex-1" />

              <span className="text-xs" style={{ color: "#888580" }}>
                {currentMoveIndex === -1
                  ? "Starting Position"
                  : `Move ${Math.floor(currentMoveIndex / 2) + 1} · ${currentMoveIndex % 2 === 0 ? "White" : "Black"}`}
              </span>
            </div>

            {/* Game summary — after full analysis */}
            {analysisComplete && (
              <div className="w-full max-w-[600px] mt-4 animate-slide-up">
                <GameSummary analyses={moveAnalyses} history={history} />
              </div>
            )}
          </div>

          {/* ── Sidebar ───────────────────────────────────────────────── */}
          <div className="w-full lg:w-[296px] shrink-0 flex flex-col gap-3 mt-4 lg:mt-0 lg:ml-4">
            {/* Analyze button */}
            {!isAnalyzing && !analysisComplete && (
              <button
                id="analyze-btn"
                onClick={runFullAnalysis}
                className="w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl transition-all duration-200 text-sm animate-pulse-glow"
                style={{ background: "#81b64c", color: "#1a1a1a" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#629432")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "#81b64c")
                }
              >
                <Search className="h-4 w-4" />
                Analyze Game
              </button>
            )}

            {/* Progress */}
            {isAnalyzing && (
              <div
                className="p-4 rounded-xl"
                style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}
              >
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: "#e8e8e8" }}>Analyzing…</span>
                  <span style={{ color: "#81b64c" }} className="font-bold">
                    {analysisProgress}%
                  </span>
                </div>
                <div
                  className="w-full h-1.5 rounded-full overflow-hidden"
                  style={{ background: "#1a1a1a" }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${analysisProgress}%`,
                      background: "#81b64c",
                    }}
                  />
                </div>
                <p className="text-xs mt-2" style={{ color: "#888580" }}>
                  Stockfish depth 16 · position{" "}
                  {Math.round((analysisProgress / 100) * allFens.length)}/
                  {allFens.length}
                </p>
              </div>
            )}

            {/* Tab panel */}
            <div
              className="flex flex-col flex-1 rounded-xl overflow-hidden"
              style={{ background: "#2c2c2c", border: "1px solid #3d3b39" }}
            >
              {/* Tab bar */}
              <div
                className="flex shrink-0"
                style={{ borderBottom: "1px solid #3d3b39" }}
              >
                {(["moves", "analysis"] as const).map((tab) => {
                  const active = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      id={`tab-${tab}`}
                      onClick={() => setActiveTab(tab)}
                      className="flex-1 py-3 text-sm font-semibold capitalize transition-colors duration-150 relative"
                      style={{ color: active ? "#81b64c" : "#888580" }}
                    >
                      {tab === "moves" ? "Moves" : "Analysis"}
                      {active && (
                        <span
                          className="absolute bottom-0 left-0 w-full h-0.5"
                          style={{ background: "#81b64c" }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-hidden min-h-[280px]">
                {activeTab === "moves" ? (
                  <MoveList
                    history={history}
                    currentMoveIndex={currentMoveIndex}
                    onMoveSelect={handleMoveSelect}
                    analyses={moveAnalyses}
                  />
                ) : (
                  <div className="p-3 h-full overflow-y-auto">
                    {currentMoveIndex >= 0 ? (
                      moveAnalyses[currentMoveIndex] ? (
                        <AnalysisPanel
                          analysis={moveAnalyses[currentMoveIndex] ?? null}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                          <span className="text-3xl">⚙️</span>
                          <p
                            className="text-sm text-center"
                            style={{ color: "#888580" }}
                          >
                            Click{" "}
                            <strong style={{ color: "#81b64c" }}>
                              Analyze Game
                            </strong>{" "}
                            to see per-move analysis
                          </p>
                        </div>
                      )
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                        <span className="text-3xl">📋</span>
                        <p
                          className="text-sm text-center"
                          style={{ color: "#888580" }}
                        >
                          Select a move to see its analysis
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
