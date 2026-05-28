import { Chess } from "chess.js";
import { parseGame, type ParseTree } from "@mliebelt/pgn-parser";

/**
 * Sanitize a raw PGN string before handing it to the parser.
 * Handles copy-paste artifacts from Chess.com and other sites.
 */
export function cleanPgn(pgn: string): string {
  if (!pgn) return "";

  const lines = pgn
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u00A0/g, " ") // non-breaking spaces
    .split("\n")
    // Drop lines that are just markdown/comment noise (start with #)
    // but only at the line level — # inside a move string (checkmate) is fine
    .filter((line) => !line.trimStart().startsWith("#"));

  // pgn-parser requires a blank line between the headers and the move list.
  // Find the last header line and insert one if it's missing.
  let lastHeaderIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trimStart().startsWith("[")) lastHeaderIdx = i;
  }
  if (
    lastHeaderIdx !== -1 &&
    lastHeaderIdx < lines.length - 1 &&
    lines[lastHeaderIdx + 1].trim() !== ""
  ) {
    lines.splice(lastHeaderIdx + 1, 0, "");
  }

  return lines.join("\n").trim();
}

/**
 * Parse a PGN string using @mliebelt/pgn-parser.
 * Returns a ParseTree on success, throws on failure.
 * This is the single, authoritative parsing path — no chess.js fallback.
 */
export function parsePgn(pgn: string): ParseTree {
  const cleaned = cleanPgn(pgn);
  return parseGame(cleaned);
}

/**
 * Build a chess.js Chess instance by replaying moves from a ParseTree.
 * Using chess.js only for game-state management (not PGN parsing).
 */
export function buildGameFromParseTree(tree: ParseTree): Chess {
  const chess = new Chess();
  for (const moveObj of tree.moves) {
    const san = moveObj.notation.notation;
    chess.move(san);
  }
  return chess;
}

export function getValidMoves(fen: string): string[] {
  return new Chess(fen).moves();
}
