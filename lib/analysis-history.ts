import type { MoveAnalysis } from "@/engine/analyzeMove";
import {
  getAnalysisSummaryStats,
  type AnalysisSummaryStats,
} from "@/lib/analysis-summary";

const ANALYSIS_HISTORY_KEY = "chesspro.analysis-history";
const SELECTED_ANALYSIS_KEY = "chesspro.selected-analysis-id";
const MAX_ANALYSIS_HISTORY_ITEMS = 20;

export interface StoredVerboseMove {
  from: string;
  to: string;
}

export interface AnalysisHistoryEntry {
  id: string;
  createdAt: string;
  pgn: string;
  whitePlayer: string;
  blackPlayer: string;
  history: string[];
  verboseHistory: StoredVerboseMove[];
  allFens: string[];
  currentMoveIndex: number;
  moveAnalyses: Record<number, MoveAnalysis>;
  summary: AnalysisSummaryStats;
}

interface CreateAnalysisHistoryEntryInput {
  pgn: string;
  whitePlayer: string;
  blackPlayer: string;
  history: string[];
  verboseHistory: StoredVerboseMove[];
  allFens: string[];
  currentMoveIndex: number;
  moveAnalyses: Record<number, MoveAnalysis>;
}

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function generateHistoryId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `analysis-${Date.now()}`;
}

export function createAnalysisHistoryEntry({
  pgn,
  whitePlayer,
  blackPlayer,
  history,
  verboseHistory,
  allFens,
  currentMoveIndex,
  moveAnalyses,
}: CreateAnalysisHistoryEntryInput): AnalysisHistoryEntry {
  return {
    id: generateHistoryId(),
    createdAt: new Date().toISOString(),
    pgn,
    whitePlayer,
    blackPlayer,
    history,
    verboseHistory,
    allFens,
    currentMoveIndex,
    moveAnalyses,
    summary: getAnalysisSummaryStats(moveAnalyses, history),
  };
}

export function getAnalysisHistory(): AnalysisHistoryEntry[] {
  if (!canUseStorage()) return [];

  try {
    const raw = window.localStorage.getItem(ANALYSIS_HISTORY_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is AnalysisHistoryEntry =>
        !!item &&
        typeof item.id === "string" &&
        typeof item.pgn === "string" &&
        Array.isArray(item.history),
    );
  } catch {
    return [];
  }
}

export function getAnalysisHistoryEntry(id: string): AnalysisHistoryEntry | null {
  return getAnalysisHistory().find((entry) => entry.id === id) ?? null;
}

export function saveAnalysisHistoryEntry(entry: AnalysisHistoryEntry): void {
  if (!canUseStorage()) return;

  const nextEntries = [entry, ...getAnalysisHistory().filter((item) => item.id !== entry.id)]
    .slice(0, MAX_ANALYSIS_HISTORY_ITEMS);

  window.localStorage.setItem(ANALYSIS_HISTORY_KEY, JSON.stringify(nextEntries));
}

export function deleteAnalysisHistoryEntry(id: string): void {
  if (!canUseStorage()) return;

  const nextEntries = getAnalysisHistory().filter((entry) => entry.id !== id);
  window.localStorage.setItem(ANALYSIS_HISTORY_KEY, JSON.stringify(nextEntries));
}

export function setSelectedAnalysisEntry(id: string): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(SELECTED_ANALYSIS_KEY, id);
}

export function consumeSelectedAnalysisEntryId(): string | null {
  if (!canUseStorage()) return null;

  const selectedId = window.localStorage.getItem(SELECTED_ANALYSIS_KEY);
  if (selectedId) {
    window.localStorage.removeItem(SELECTED_ANALYSIS_KEY);
  }

  return selectedId;
}
