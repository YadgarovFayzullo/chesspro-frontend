export type MoveClassification =
  | "Best"
  | "Good"
  | "Inaccuracy"
  | "Mistake"
  | "Blunder"
  | "Book";

export interface MoveAnalysis {
  move: string;
  fenBefore: string;
  fenAfter: string;
  scoreBefore: number;
  scoreAfter: number;
  classification: MoveClassification;
  bestMove?: string;
}

export function classifyMove(
  scoreBefore: number,
  scoreAfter: number,
  sideToMove: "w" | "b",
): MoveClassification {
  // Normalize scores so positive is better for sideToMove
  const before = sideToMove === "w" ? scoreBefore : -scoreBefore;
  const after = sideToMove === "w" ? scoreAfter : -scoreAfter;

  const loss = before - after;

  if (loss <= 20) return "Best";
  if (loss <= 50) return "Good";
  if (loss <= 100) return "Inaccuracy";
  if (loss <= 250) return "Mistake";
  return "Blunder";
}

export const CLASSIFICATION_COLORS = {
  Best: "text-analysis-best bg-analysis-best-bg border-analysis-best-border",
  Good: "text-analysis-good bg-analysis-good-bg border-analysis-good-border",
  Inaccuracy:
    "text-analysis-inaccuracy bg-analysis-inaccuracy-bg border-analysis-inaccuracy-border",
  Mistake:
    "text-analysis-mistake bg-analysis-mistake-bg border-analysis-mistake-border",
  Blunder:
    "text-analysis-blunder bg-analysis-blunder-bg border-analysis-blunder-border",
  Book: "text-muted-foreground bg-muted border-card-border",
};
