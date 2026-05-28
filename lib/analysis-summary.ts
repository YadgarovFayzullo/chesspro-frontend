import type { MoveAnalysis } from "@/engine/analyzeMove";

export interface ClassificationCounts {
  Best: number;
  Good: number;
  Inaccuracy: number;
  Mistake: number;
  Blunder: number;
}

export interface AnalysisSummaryStats {
  counts: ClassificationCounts;
  overallAccuracy: number;
  whiteAccuracy: number;
  blackAccuracy: number;
  totalMoves: number;
  mostErrorPhase: "opening" | "middlegame" | "endgame";
  whiteErrors: number;
  blackErrors: number;
  summaryText: string;
}

export function countClassifications(
  analyses: Record<number, MoveAnalysis>,
  indices: number[],
): ClassificationCounts {
  const counts: ClassificationCounts = {
    Best: 0,
    Good: 0,
    Inaccuracy: 0,
    Mistake: 0,
    Blunder: 0,
  };

  for (const idx of indices) {
    const analysis = analyses[idx];
    if (analysis && analysis.classification !== "Book") {
      counts[analysis.classification as keyof ClassificationCounts] =
        (counts[analysis.classification as keyof ClassificationCounts] ?? 0) + 1;
    }
  }

  return counts;
}

export function errorCount(counts: ClassificationCounts): number {
  return counts.Blunder + counts.Mistake + counts.Inaccuracy;
}

export function buildSummaryText(
  counts: ClassificationCounts,
  accuracy: number,
  mostErrorPhase: "opening" | "middlegame" | "endgame",
  whiteErrors: number,
  blackErrors: number,
): string {
  const parts: string[] = [];

  if (counts.Blunder > 3) {
    parts.push("You made several blunders this game.");
  } else if (counts.Blunder > 0) {
    parts.push(
      `There ${counts.Blunder === 1 ? "was" : "were"} ${counts.Blunder} blunder${counts.Blunder === 1 ? "" : "s"} this game.`,
    );
  }

  if (mostErrorPhase === "opening") {
    parts.push("Most mistakes happened in the opening.");
  } else if (mostErrorPhase === "middlegame") {
    parts.push("The middlegame was where most errors occurred.");
  } else {
    parts.push("Errors were concentrated in the endgame.");
  }

  if (whiteErrors > blackErrors + 2) {
    parts.push("White struggled more with accuracy.");
  } else if (blackErrors > whiteErrors + 2) {
    parts.push("Black had more difficulty maintaining precision.");
  }

  if (accuracy >= 80) {
    parts.push("Strong game overall.");
  } else if (accuracy >= 60) {
    parts.push("A decent game with room for improvement.");
  } else {
    parts.push("There were significant mistakes — reviewing key positions would help.");
  }

  return parts.join(" ");
}

export function getAnalysisSummaryStats(
  analyses: Record<number, MoveAnalysis>,
  history: string[],
): AnalysisSummaryStats {
  const totalMoves = history.length;
  const allIndices = Array.from({ length: totalMoves }, (_, i) => i);
  const counts = countClassifications(analyses, allIndices);

  const openingIndices = allIndices.filter((i) => i <= 9);
  const middlegameIndices = allIndices.filter((i) => i >= 10 && i <= 24);
  const endgameIndices = allIndices.filter((i) => i >= 25);

  const openingErrors = errorCount(countClassifications(analyses, openingIndices));
  const middlegameErrors = errorCount(
    countClassifications(analyses, middlegameIndices),
  );
  const endgameErrors = errorCount(countClassifications(analyses, endgameIndices));

  const mostErrorPhase: "opening" | "middlegame" | "endgame" =
    openingErrors >= middlegameErrors && openingErrors >= endgameErrors
      ? "opening"
      : middlegameErrors >= endgameErrors
        ? "middlegame"
        : "endgame";

  const whiteIndices = allIndices.filter((i) => i % 2 === 0);
  const blackIndices = allIndices.filter((i) => i % 2 === 1);
  const whiteErrors = errorCount(countClassifications(analyses, whiteIndices));
  const blackErrors = errorCount(countClassifications(analyses, blackIndices));

  const whiteCounts = countClassifications(analyses, whiteIndices);
  const blackCounts = countClassifications(analyses, blackIndices);
  const whiteMoves = whiteIndices.length || 1;
  const blackMoves = blackIndices.length || 1;

  const calcAccuracy = (classificationCounts: ClassificationCounts, total: number) =>
    Math.max(
      0,
      Math.min(
        100,
        Math.round(
          100 -
            ((classificationCounts.Blunder * 3 +
              classificationCounts.Mistake * 2 +
              classificationCounts.Inaccuracy) /
              total) *
              10,
        ),
      ),
    );

  const whiteAccuracy = calcAccuracy(whiteCounts, whiteMoves);
  const blackAccuracy = calcAccuracy(blackCounts, blackMoves);
  const overallAccuracy = Math.round((whiteAccuracy + blackAccuracy) / 2);

  return {
    counts,
    overallAccuracy,
    whiteAccuracy,
    blackAccuracy,
    totalMoves,
    mostErrorPhase,
    whiteErrors,
    blackErrors,
    summaryText: buildSummaryText(
      counts,
      overallAccuracy,
      mostErrorPhase,
      whiteErrors,
      blackErrors,
    ),
  };
}
