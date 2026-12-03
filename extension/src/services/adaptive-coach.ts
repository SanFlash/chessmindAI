import type { TrainingReviewRecord, GamePhase } from "./training-intelligence";
import { phaseForMove } from "./training-intelligence";

export interface WeaknessSignal {
  phase: GamePhase;
  criticalMoves: number;
  affectedGames: number;
  evidence: "emerging" | "recurring";
}

export interface AdaptiveCoachReport {
  gamesReviewed: number;
  movesReviewed: number;
  sampleConfidence: "insufficient" | "early" | "developing";
  currentAverageLoss: number | null;
  previousAverageLoss: number | null;
  trend: "improving" | "declining" | "stable" | "insufficient";
  gradeRates: { blunderPct: number; mistakePct: number; inaccuracyPct: number };
  weaknesses: WeaknessSignal[];
  nextFocus: string;
  focusReason: string;
  recommendedMinutes: number;
}

/** Aggregates only completed engine-reviewed games; phase labels use move-number bands as a study proxy. */
export function buildAdaptiveCoachReport(reviews: TrainingReviewRecord[]): AdaptiveCoachReport {
  const ordered = [...reviews].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const all = ordered.flatMap((review) => review.moves);
  const rated = all.filter((move) => move.centipawnLoss !== null && Number.isFinite(move.centipawnLoss));
  const average = (moves: typeof rated): number | null => moves.length
    ? Math.round(moves.reduce((sum, move) => sum + (move.centipawnLoss ?? 0), 0) / moves.length)
    : null;
  const recentReviews = ordered.slice(-3);
  const previousReviews = ordered.slice(-6, -3);
  const recentMoves = recentReviews.flatMap((review) => review.moves)
    .filter((move) => move.centipawnLoss !== null && Number.isFinite(move.centipawnLoss));
  const previousMoves = previousReviews.flatMap((review) => review.moves)
    .filter((move) => move.centipawnLoss !== null && Number.isFinite(move.centipawnLoss));
  const currentAverageLoss = average(recentMoves);
  const previousAverageLoss = average(previousMoves);
  const trend = currentAverageLoss === null || previousAverageLoss === null ? "insufficient"
    : currentAverageLoss < previousAverageLoss - 10 ? "improving"
    : currentAverageLoss > previousAverageLoss + 10 ? "declining" : "stable";
  const blunders = all.filter((move) => move.grade === "blunder").length;
  const mistakes = all.filter((move) => move.grade === "mistake").length;
  const inaccuracies = all.filter((move) => move.grade === "inaccuracy").length;
  const phaseStats = (["opening", "middlegame", "endgame"] as const).map((phase) => {
    const affected = ordered.map((review) => ({
      id: review.id,
      count: review.moves.filter((move) => phaseForMove(move.moveNumber) === phase &&
        (move.grade === "mistake" || move.grade === "blunder")).length
    })).filter((item) => item.count > 0);
    return {
      phase,
      criticalMoves: affected.reduce((sum, item) => sum + item.count, 0),
      affectedGames: affected.length,
      evidence: affected.length >= 2 ? "recurring" as const : "emerging" as const
    };
  }).filter((item) => item.criticalMoves > 0)
    .sort((a, b) => b.affectedGames - a.affectedGames || b.criticalMoves - a.criticalMoves);
  const focus = phaseStats[0];
  const nextFocus = focus?.phase ?? (inaccuracies >= 3 ? "move-selection" : "balanced-practice");
  const focusReason = focus
    ? `${focus.criticalMoves} mistake/blunder decisions across ${focus.affectedGames} reviewed game(s) in the ${focus.phase} move-number band.`
    : inaccuracies >= 3
      ? `${inaccuracies} inaccuracies were recorded; practise comparing candidate moves and forcing replies.`
      : "No repeated critical weakness is visible yet. Continue reviewing complete games to build a reliable baseline.";
  return {
    gamesReviewed: ordered.length,
    movesReviewed: all.length,
    sampleConfidence: ordered.length < 3 ? "insufficient" : ordered.length < 6 ? "early" : "developing",
    currentAverageLoss,
    previousAverageLoss,
    trend,
    gradeRates: {
      blunderPct: all.length ? Math.round(blunders / all.length * 100) : 0,
      mistakePct: all.length ? Math.round(mistakes / all.length * 100) : 0,
      inaccuracyPct: all.length ? Math.round(inaccuracies / all.length * 100) : 0
    },
    weaknesses: phaseStats,
    nextFocus,
    focusReason,
    recommendedMinutes: focus?.evidence === "recurring" ? 25 : focus ? 20 : 15
  };
}
