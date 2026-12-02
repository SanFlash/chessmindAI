import type { MoveGrade } from "./game-review";

export type TrainingPerspective = "w" | "b" | "both";
export type GamePhase = "opening" | "middlegame" | "endgame";

export interface TrainingReviewMove {
  ply: number;
  moveNumber: number;
  color: "w" | "b";
  actualMoveSan: string;
  bestMoveSan: string | null;
  engineLineSan?: string[];
  fen: string;
  grade: MoveGrade;
  centipawnLoss: number | null;
}

export interface TrainingReviewRecord {
  id: string;
  completedAt: string;
  totalPlies: number;
  moves: TrainingReviewMove[];
}

export interface TrainingExercise {
  id: string;
  fen: string;
  moveNumber: number;
  color: "w" | "b";
  actualMoveSan: string;
  engineMoveSan: string;
  engineLineSan?: string[];
  grade: MoveGrade;
  centipawnLoss: number;
  phase: GamePhase;
}

export interface TrainingRecommendation {
  id: string;
  title: string;
  detail: string;
  evidenceCount: number;
  priority: "high" | "medium" | "baseline";
}

export interface TrainingPlan {
  perspective: TrainingPerspective;
  gamesReviewed: number;
  movesReviewed: number;
  ratedMoves: number;
  averageCentipawnLoss: number | null;
  grades: Record<MoveGrade, number>;
  phaseBreakdown: Record<GamePhase, { moves: number; inaccuracies: number; mistakes: number; blunders: number }>;
  recommendations: TrainingRecommendation[];
  exercises: TrainingExercise[];
}

export function phaseForMove(moveNumber: number): GamePhase {
  if (moveNumber <= 10) return "opening";
  if (moveNumber <= 30) return "middlegame";
  return "endgame";
}

/** Builds a descriptive training plan only from completed, engine-reviewed moves. */
export function buildTrainingPlan(
  reviews: TrainingReviewRecord[],
  perspective: TrainingPerspective = "both"
): TrainingPlan {
  const allMoves = reviews.flatMap((review) => review.moves);
  const moves = allMoves.filter((move) => perspective === "both" || move.color === perspective);
  const grades: Record<MoveGrade, number> = {
    best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, unrated: 0
  };
  const phaseBreakdown: TrainingPlan["phaseBreakdown"] = {
    opening: { moves: 0, inaccuracies: 0, mistakes: 0, blunders: 0 },
    middlegame: { moves: 0, inaccuracies: 0, mistakes: 0, blunders: 0 },
    endgame: { moves: 0, inaccuracies: 0, mistakes: 0, blunders: 0 }
  };
  let lossTotal = 0;
  let ratedMoves = 0;
  for (const move of moves) {
    grades[move.grade] += 1;
    const phase = phaseForMove(move.moveNumber);
    phaseBreakdown[phase].moves += 1;
    if (move.grade === "inaccuracy") phaseBreakdown[phase].inaccuracies += 1;
    if (move.grade === "mistake") phaseBreakdown[phase].mistakes += 1;
    if (move.grade === "blunder") phaseBreakdown[phase].blunders += 1;
    if (move.centipawnLoss !== null && Number.isFinite(move.centipawnLoss)) {
      lossTotal += move.centipawnLoss;
      ratedMoves += 1;
    }
  }

  const highLossByPhase = (["opening", "middlegame", "endgame"] as const)
    .map((phase) => ({
      phase,
      count: phaseBreakdown[phase].mistakes + phaseBreakdown[phase].blunders
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const recommendations: TrainingRecommendation[] = [];
  const critical = grades.blunder + grades.mistake;
  if (critical > 0) {
    recommendations.push({
      id: "critical-decisions",
      title: "Revisit high-impact decisions",
      detail: `Your reviewed games contain ${grades.blunder} blunder(s) and ${grades.mistake} mistake(s). Replay the positions and compare your choice with the engine's top move.`,
      evidenceCount: critical,
      priority: grades.blunder >= 2 || critical >= 5 ? "high" : "medium"
    });
  }
  if (highLossByPhase[0] && highLossByPhase[0].count >= 2) {
    const phase = highLossByPhase[0].phase;
    recommendations.push({
      id: `phase-${phase}`,
      title: `Focus on ${phase} decisions`,
      detail: `${highLossByPhase[0].count} reviewed moves in this phase were graded mistake or blunder. Use the linked positions as a focused replay set.`,
      evidenceCount: highLossByPhase[0].count,
      priority: highLossByPhase[0].count >= 4 ? "high" : "medium"
    });
  }
  if (grades.inaccuracy >= 3) {
    recommendations.push({
      id: "move-consistency",
      title: "Improve move-selection consistency",
      detail: `${grades.inaccuracy} moves were graded inaccuracy. Before committing, compare candidate moves and check forcing replies.`,
      evidenceCount: grades.inaccuracy,
      priority: grades.inaccuracy >= 6 ? "high" : "medium"
    });
  }
  if (reviews.length < 3) {
    recommendations.push({
      id: "baseline-sample",
      title: "Build a broader review baseline",
      detail: `Only ${reviews.length} completed game(s) are stored. Review at least three games before treating patterns as recurring.`,
      evidenceCount: reviews.length,
      priority: "baseline"
    });
  }
  if (!recommendations.length && reviews.length > 0) {
    recommendations.push({
      id: "maintain-review",
      title: "Maintain the review routine",
      detail: "No repeated high-loss pattern is visible in this sample. Keep reviewing completed games and compare trends over time.",
      evidenceCount: moves.length,
      priority: "baseline"
    });
  }

  const exercises = reviews.flatMap((review) => review.moves
    .filter((move) =>
      (perspective === "both" || move.color === perspective) &&
      move.centipawnLoss !== null &&
      move.centipawnLoss > 20 &&
      Boolean(move.bestMoveSan) &&
      move.bestMoveSan !== move.actualMoveSan
    )
    .map((move): TrainingExercise => ({
      id: `${review.id}:${move.ply}`,
      fen: move.fen,
      moveNumber: move.moveNumber,
      color: move.color,
      actualMoveSan: move.actualMoveSan,
      engineMoveSan: move.bestMoveSan!,
      engineLineSan: move.engineLineSan?.length ? move.engineLineSan.slice(0, 5) : [move.bestMoveSan!],
      grade: move.grade,
      centipawnLoss: move.centipawnLoss!,
      phase: phaseForMove(move.moveNumber)
    })))
    .sort((a, b) => b.centipawnLoss - a.centipawnLoss)
    .slice(0, 5);

  return {
    perspective,
    gamesReviewed: reviews.length,
    movesReviewed: moves.length,
    ratedMoves,
    averageCentipawnLoss: ratedMoves ? Math.round(lossTotal / ratedMoves) : null,
    grades,
    phaseBreakdown,
    recommendations,
    exercises
  };
}
