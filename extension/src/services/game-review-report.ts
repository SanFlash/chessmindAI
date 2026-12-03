import type { MoveReview } from "./game-review";

export interface SideReviewSummary {
  moves: number;
  ratedMoves: number;
  averageCentipawnLoss: number | null;
  qualityScore: number | null;
  blunders: number;
  mistakes: number;
  inaccuracies: number;
}

export interface GameReviewReport {
  totalMoves: number;
  ratedMoves: number;
  averageCentipawnLoss: number | null;
  qualityScore: number | null;
  criticalMoments: number;
  grades: Record<"best" | "good" | "inaccuracy" | "mistake" | "blunder" | "unrated", number>;
  white: SideReviewSummary;
  black: SideReviewSummary;
  biggestLosses: MoveReview[];
}

function summarizeSide(rows: MoveReview[]): SideReviewSummary {
  const rated = rows.filter((row) => row.centipawnLoss !== null);
  const average = rated.length ? rated.reduce((sum, row) => sum + (row.centipawnLoss ?? 0), 0) / rated.length : null;
  return {
    moves: rows.length,
    ratedMoves: rated.length,
    averageCentipawnLoss: average === null ? null : Math.round(average),
    qualityScore: average === null ? null : Math.max(0, Math.min(100, Math.round(100 - average / 5))),
    blunders: rows.filter((row) => row.grade === "blunder").length,
    mistakes: rows.filter((row) => row.grade === "mistake").length,
    inaccuracies: rows.filter((row) => row.grade === "inaccuracy").length
  };
}

/** Descriptive report metrics; qualityScore is a transparent heuristic, not an Elo or FIDE accuracy metric. */
export function buildGameReviewReport(rows: MoveReview[]): GameReviewReport {
  const rated = rows.filter((row) => row.centipawnLoss !== null);
  const average = rated.length ? rated.reduce((sum, row) => sum + (row.centipawnLoss ?? 0), 0) / rated.length : null;
  const grades = {
    best: rows.filter((row) => row.grade === "best").length,
    good: rows.filter((row) => row.grade === "good").length,
    inaccuracy: rows.filter((row) => row.grade === "inaccuracy").length,
    mistake: rows.filter((row) => row.grade === "mistake").length,
    blunder: rows.filter((row) => row.grade === "blunder").length,
    unrated: rows.filter((row) => row.grade === "unrated").length
  };
  return {
    totalMoves: rows.length,
    ratedMoves: rated.length,
    averageCentipawnLoss: average === null ? null : Math.round(average),
    qualityScore: average === null ? null : Math.max(0, Math.min(100, Math.round(100 - average / 5))),
    criticalMoments: grades.blunder + grades.mistake,
    grades,
    white: summarizeSide(rows.filter((row) => row.color === "w")),
    black: summarizeSide(rows.filter((row) => row.color === "b")),
    biggestLosses: [...rated].sort((a, b) => (b.centipawnLoss ?? 0) - (a.centipawnLoss ?? 0)).slice(0, 3)
  };
}
