import type { TrainingReviewRecord } from "./training-intelligence";

export interface PerformanceAnalytics {
  games: number;
  moves: number;
  ratedMoves: number;
  averageCentipawnLoss: number | null;
  criticalMoves: number;
  trend: "improving" | "declining" | "stable" | "insufficient-data";
  recentAverage: number | null;
  previousAverage: number | null;
  sampleLabel: "limited" | "developing" | "established";
  gradeCounts: Record<"best" | "good" | "inaccuracy" | "mistake" | "blunder" | "unrated", number>;
}

export function buildPerformanceAnalytics(records: TrainingReviewRecord[]): PerformanceAnalytics {
  const moves = records.flatMap((record) => record.moves);
  const rated = moves.filter((move) => move.centipawnLoss !== null && Number.isFinite(move.centipawnLoss));
  const average = (items: typeof rated) => items.length ? items.reduce((sum, move) => sum + (move.centipawnLoss ?? 0), 0) / items.length : null;
  const recentGames = records.slice(-5);
  const previousGames = records.slice(-10, -5);
  const recent = average(recentGames.flatMap((record) => record.moves).filter((move) => move.centipawnLoss !== null && Number.isFinite(move.centipawnLoss)));
  const previous = average(previousGames.flatMap((record) => record.moves).filter((move) => move.centipawnLoss !== null && Number.isFinite(move.centipawnLoss)));
  const gradeCounts = { best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, unrated: 0 };
  for (const move of moves) gradeCounts[move.grade] += 1;
  return {
    games: records.length, moves: moves.length, ratedMoves: rated.length,
    averageCentipawnLoss: average(rated) === null ? null : Math.round(average(rated)!),
    criticalMoves: gradeCounts.mistake + gradeCounts.blunder,
    trend: recent === null || previous === null ? "insufficient-data" : recent < previous - 5 ? "improving" : recent > previous + 5 ? "declining" : "stable",
    recentAverage: recent === null ? null : Math.round(recent),
    previousAverage: previous === null ? null : Math.round(previous),
    sampleLabel: records.length < 3 ? "limited" : records.length < 10 ? "developing" : "established",
    gradeCounts
  };
}
