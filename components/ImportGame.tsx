"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  Search,
  Upload,
  User,
  Calendar,
  Clock,
  ChevronRight,
  Loader2,
  FileUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = "pgn" | "upload" | "chesscom";

interface ChessComPlayer {
  username: string;
  result: string;
}

interface ChessComGame {
  pgn: string;
  white: ChessComPlayer;
  black: ChessComPlayer;
  end_time: number;
  time_control: string;
}

interface GameRow {
  date: string;
  opponent: string;
  result: "Win" | "Loss" | "Draw";
  timeControl: string;
  pgn: string;
}

interface ImportGameProps {
  onImportPgn: (pgn: string) => void;
  className?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseResult(game: ChessComGame, username: string): "Win" | "Loss" | "Draw" {
  const lower = username.toLowerCase();
  const isWhite = game.white.username.toLowerCase() === lower;
  const myResult = isWhite ? game.white.result : game.black.result;
  if (myResult === "win") return "Win";
  if (["checkmated", "timeout", "resigned", "lose", "abandoned"].includes(myResult))
    return "Loss";
  return "Draw";
}

function formatDate(unixTs: number): string {
  return new Date(unixTs * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTimeControl(tc: string): string {
  if (tc.startsWith("1/")) return "Daily";
  const [base, increment] = tc.split("+").map(Number);
  const minutes = Math.floor(base / 60);
  const seconds = base % 60;
  const baseStr = seconds === 0 ? `${minutes}m` : `${minutes}m${seconds}s`;
  return increment ? `${baseStr}+${increment}s` : baseStr;
}

// ─── Tab button ───────────────────────────────────────────────────────────────

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function TabButton({ active, onClick, children }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex-1 py-3 text-sm font-semibold transition-colors duration-150 relative"
      style={{ color: active ? "#81b64c" : "#888580" }}
      onMouseEnter={(e) => {
        if (!active) e.currentTarget.style.color = "#e8e8e8";
      }}
      onMouseLeave={(e) => {
        if (!active) e.currentTarget.style.color = "#888580";
      }}
    >
      {children}
      {active && (
        <span
          className="absolute bottom-0 left-0 w-full h-0.5"
          style={{ background: "#81b64c" }}
        />
      )}
    </button>
  );
}

// ─── Tab: Paste PGN ───────────────────────────────────────────────────────────

function PastePgnTab({ onImportPgn }: { onImportPgn: (pgn: string) => void }) {
  const [pgnText, setPgnText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pgnText.trim();
    if (trimmed) onImportPgn(trimmed);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        id="pgn-textarea"
        className="w-full h-36 p-3 text-sm font-mono resize-none outline-none transition-all duration-150"
        style={{
          background: "#1a1a1a",
          border: "1px solid #3d3b39",
          borderRadius: "8px",
          color: "#e8e8e8",
          caretColor: "#81b64c",
        }}
        placeholder="Paste your PGN here…"
        value={pgnText}
        onChange={(e) => setPgnText(e.target.value)}
        onFocus={(e) => (e.currentTarget.style.borderColor = "#81b64c")}
        onBlur={(e) => (e.currentTarget.style.borderColor = "#3d3b39")}
      />
      <button
        id="analyze-pgn-btn"
        type="submit"
        disabled={!pgnText.trim()}
        className="w-full py-2.5 rounded-lg font-semibold text-sm transition-all duration-150 disabled:opacity-40"
        style={{ background: "#81b64c", color: "#1a1a1a" }}
        onMouseEnter={(e) => {
          if (pgnText.trim()) e.currentTarget.style.background = "#629432";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "#81b64c";
        }}
      >
        Analyze Game
      </button>
    </form>
  );
}

// ─── Tab: Upload PGN ──────────────────────────────────────────────────────────

function UploadPgnTab({ onImportPgn }: { onImportPgn: (pgn: string) => void }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const readFile = useCallback(
    (file: File) => {
      setError(null);
      if (!file.name.endsWith(".pgn")) {
        setError("Please select a .pgn file.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result;
        if (typeof text === "string" && text.trim()) {
          onImportPgn(text);
        } else {
          setError("The file appears to be empty.");
        }
      };
      reader.onerror = () => setError("Failed to read the file.");
      reader.readAsText(file);
    },
    [onImportPgn],
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className="flex flex-col items-center justify-center gap-3 rounded-xl p-10 cursor-pointer transition-all duration-150 select-none"
        style={{
          border: isDragOver ? "2px dashed #81b64c" : "2px dashed #3d3b39",
          background: isDragOver ? "rgba(129,182,76,0.07)" : "rgba(0,0,0,0.15)",
        }}
        onMouseEnter={(e) => {
          if (!isDragOver) {
            e.currentTarget.style.borderColor = "#555250";
            e.currentTarget.style.background = "rgba(255,255,255,0.03)";
          }
        }}
        onMouseLeave={(e) => {
          if (!isDragOver) {
            e.currentTarget.style.borderColor = "#3d3b39";
            e.currentTarget.style.background = "rgba(0,0,0,0.15)";
          }
        }}
      >
        <div
          className="rounded-full p-3 transition-colors"
          style={{
            background: isDragOver ? "rgba(129,182,76,0.18)" : "#242424",
          }}
        >
          <FileUp
            className="h-6 w-6 transition-colors"
            style={{ color: isDragOver ? "#81b64c" : "#888580" }}
          />
        </div>
        <div className="text-center space-y-1">
          <p
            className="text-sm font-medium"
            style={{ color: isDragOver ? "#81b64c" : "#c8c6c4" }}
          >
            {isDragOver ? "Release to upload" : "Drop a .pgn file here"}
          </p>
          <p className="text-xs" style={{ color: "#888580" }}>
            or click to browse
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pgn"
        className="hidden"
        onChange={handleFileChange}
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150"
        style={{
          background: "#242424",
          color: "#c8c6c4",
          border: "1px solid #3d3b39",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "#3d3b39";
          e.currentTarget.style.color = "#e8e8e8";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "#242424";
          e.currentTarget.style.color = "#c8c6c4";
        }}
      >
        <Upload className="h-4 w-4" />
        Choose File
      </button>

      {error && (
        <p className="text-xs" style={{ color: "#e05252" }}>
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Tab: Chess.com ───────────────────────────────────────────────────────────

const RESULT_STYLE: Record<"Win" | "Loss" | "Draw", { bg: string; border: string; text: string; dot: string }> = {
  Win:  { bg: "rgba(130,202,69,0.12)",  border: "rgba(130,202,69,0.30)",  text: "#82ca45", dot: "#82ca45" },
  Loss: { bg: "rgba(224,82,82,0.12)",   border: "rgba(224,82,82,0.30)",   text: "#e05252", dot: "#e05252" },
  Draw: { bg: "rgba(136,133,128,0.12)", border: "rgba(136,133,128,0.25)", text: "#888580", dot: "#888580" },
};

function ChessComTab({ onImportPgn }: { onImportPgn: (pgn: string) => void }) {
  const [username, setUsername] = useState("");
  const [games, setGames] = useState<GameRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const findGames = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    if (!name) return;

    setIsLoading(true);
    setError(null);
    setGames([]);
    setSearched(false);

    try {
      const archivesRes = await fetch(
        `https://api.chess.com/pub/player/${encodeURIComponent(name)}/games/archives`,
      );
      if (!archivesRes.ok) {
        throw new Error(
          archivesRes.status === 404 ? "Player not found." : "Chess.com API error.",
        );
      }

      const archivesData: { archives: string[] } = await archivesRes.json();
      if (!archivesData.archives?.length) {
        throw new Error("No game archives found for this player.");
      }

      const latestUrl = archivesData.archives[archivesData.archives.length - 1];
      const gamesRes = await fetch(latestUrl);
      if (!gamesRes.ok) throw new Error("Failed to fetch games archive.");

      const gamesData: { games: ChessComGame[] } = await gamesRes.json();
      if (!gamesData.games?.length) {
        throw new Error("No games found in the latest archive.");
      }

      const rows: GameRow[] = gamesData.games
        .slice(-10)
        .reverse()
        .map((g) => {
          const result = parseResult(g, name);
          const opponent =
            g.white.username.toLowerCase() === name.toLowerCase()
              ? g.black.username
              : g.white.username;
          return {
            date: formatDate(g.end_time),
            opponent,
            result,
            timeControl: formatTimeControl(g.time_control),
            pgn: g.pgn,
          };
        });

      setGames(rows);
      setSearched(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to fetch games.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Search form */}
      <form onSubmit={findGames} className="flex gap-2">
        <div className="relative flex-1">
          <User
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
            style={{ color: "#888580" }}
          />
          <input
            id="chesscom-username-input"
            type="text"
            className="w-full pl-9 pr-3 py-2.5 text-sm outline-none transition-all duration-150"
            style={{
              background: "#1a1a1a",
              border: "1px solid #3d3b39",
              borderRadius: "8px",
              color: "#e8e8e8",
            }}
            placeholder="Chess.com username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onFocus={(e) => (e.currentTarget.style.borderColor = "#81b64c")}
            onBlur={(e) => (e.currentTarget.style.borderColor = "#3d3b39")}
          />
        </div>
        <button
          id="find-games-btn"
          type="submit"
          disabled={!username.trim() || isLoading}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 disabled:opacity-40 shrink-0"
          style={{ background: "#81b64c", color: "#1a1a1a" }}
          onMouseEnter={(e) => {
            if (username.trim() && !isLoading)
              e.currentTarget.style.background = "#629432";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "#81b64c";
          }}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {isLoading ? "Searching…" : "Find"}
        </button>
      </form>

      {/* Error */}
      {error && (
        <p className="text-xs" style={{ color: "#e05252" }}>
          {error}
        </p>
      )}

      {/* Empty state */}
      {searched && !error && games.length === 0 && (
        <p className="text-sm text-center py-4" style={{ color: "#888580" }}>
          No games found.
        </p>
      )}

      {/* Game list */}
      {games.length > 0 && (
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
          {games.map((game, i) => {
            const rs = RESULT_STYLE[game.result];
            return (
              <button
                key={i}
                type="button"
                onClick={() => onImportPgn(game.pgn)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-150 group"
                style={{
                  background: "#1a1a1a",
                  border: "1px solid #3d3b39",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "#81b64c";
                  e.currentTarget.style.background = "#242424";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#3d3b39";
                  e.currentTarget.style.background = "#1a1a1a";
                }}
              >
                {/* Result dot */}
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ background: rs.dot }}
                />

                {/* Opponent */}
                <span className="flex-1 text-sm font-medium truncate" style={{ color: "#e8e8e8" }}>
                  {game.opponent}
                </span>

                {/* Time control */}
                <div className="flex items-center gap-1 shrink-0" style={{ color: "#888580" }}>
                  <Clock className="h-3 w-3" />
                  <span className="text-xs">{game.timeControl}</span>
                </div>

                {/* Date */}
                <div className="hidden sm:flex items-center gap-1 shrink-0" style={{ color: "#888580" }}>
                  <Calendar className="h-3 w-3" />
                  <span className="text-xs">{game.date}</span>
                </div>

                {/* Result badge */}
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded shrink-0 min-w-[40px] text-center"
                  style={{
                    background: rs.bg,
                    border: `1px solid ${rs.border}`,
                    color: rs.text,
                  }}
                >
                  {game.result}
                </span>

                <ChevronRight
                  className="h-4 w-4 shrink-0 transition-colors"
                  style={{ color: "#555250" }}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ImportGame({ onImportPgn, className }: ImportGameProps) {
  const [activeTab, setActiveTab] = useState<Tab>("pgn");

  return (
    <div
      className={cn("p-5 rounded-2xl shadow-2xl w-full", className)}
      style={{
        background: "#2c2c2c",
        border: "1px solid #3d3b39",
        boxShadow: "0 12px 48px rgba(0,0,0,0.5), 0 0 0 1px rgba(129,182,76,0.08)",
      }}
    >
      {/* Tab bar */}
      <div
        className="flex mb-5"
        style={{ borderBottom: "1px solid #3d3b39" }}
      >
        <TabButton active={activeTab === "pgn"}     onClick={() => setActiveTab("pgn")}>
          Paste PGN
        </TabButton>
        <TabButton active={activeTab === "upload"}  onClick={() => setActiveTab("upload")}>
          Upload
        </TabButton>
        <TabButton active={activeTab === "chesscom"} onClick={() => setActiveTab("chesscom")}>
          Chess.com
        </TabButton>
      </div>

      {activeTab === "pgn"      && <PastePgnTab   onImportPgn={onImportPgn} />}
      {activeTab === "upload"   && <UploadPgnTab  onImportPgn={onImportPgn} />}
      {activeTab === "chesscom" && <ChessComTab   onImportPgn={onImportPgn} />}
    </div>
  );
}
