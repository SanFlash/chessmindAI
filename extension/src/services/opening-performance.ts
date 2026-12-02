import type { MoveGrade } from "./game-review";
import type { OpeningMoveEngineReview } from "./opening-preparation";

export interface OpeningReviewRecord {
  id: string;
  player: string;
  lineId: string;
  label: string;
  color: "w" | "b";
  moves: string[];
  completedAt: string;
  depth: number;
  rows: OpeningMoveEngineReview[];
}

export interface OpeningWeakDecision {
  ply: number;
  moveNumber: number;
  color: "w" | "b";
  played: string;
  engineMove: string | null;
  grade: MoveGrade;
  averageLoss: number;
  occurrences: number;
}

export interface OpeningLinePerformance {
  lineId: string;
  label: string;
  color: "w" | "b";
  reviews: number;
  ratedMoves: number;
  averageLoss: number | null;
  criticalMoves: number;
  latestAt: string;
  previousAverageLoss: number | null;
  trend: "improving" | "declining" | "stable" | "insufficient";
}

export interface OpeningPerformanceReport {
  reviews: number;
  linesReviewed: number;
  ratedMoves: number;
  averageLoss: number | null;
  grades: Record<MoveGrade, number>;
  linePerformance: OpeningLinePerformance[];
  weakDecisions: OpeningWeakDecision[];
  recommendations: string[];
  note: string;
}

const emptyGrades = (): Record<MoveGrade, number> => ({
  best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, unrated: 0
});

function average(values: number[]): number | null {
  return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;
}

/** Aggregates only completed Stockfish opening reviews; PGN outcome is not used as engine-quality evidence. */
export function buildOpeningPerformanceReport(records: OpeningReviewRecord[], player?: string): OpeningPerformanceReport {
  const normalizedPlayer = player?.trim().toLocaleLowerCase();
  const scopedRecords = normalizedPlayer
    ? records.filter((record) => record.player.trim().toLocaleLowerCase() === normalizedPlayer)
    : records;
  const grades = emptyGrades();
  const allRated: number[] = [];
  const byLine = new Map<string, OpeningReviewRecord[]>();
  const byDecision = new Map<string, OpeningMoveEngineReview[]>();

  for (const record of scopedRecords) {
    const list = byLine.get(record.lineId) ?? [];
    list.push(record);
    byLine.set(record.lineId, list);
    for (const row of record.rows) {
      grades[row.grade] += 1;
      if (row.centipawnLoss !== null && Number.isFinite(row.centipawnLoss)) allRated.push(row.centipawnLoss);
      const key = [record.lineId, row.ply, row.color].join("|");
      const decision = byDecision.get(key) ?? [];
      decision.push(row);
      byDecision.set(key, decision);
    }
  }

  const linePerformance: OpeningLinePerformance[] = [...byLine.entries()].map(([lineId, lineRecords]) => {
    const ordered = [...lineRecords].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
    const latest = ordered[ordered.length - 1];
    const allRows = ordered.flatMap((record) => record.rows);
    const rated = allRows.map((row) => row.centipawnLoss).filter((value): value is number => value !== null && Number.isFinite(value));
    const latestRated = latest.rows.map((row) => row.centipawnLoss).filter((value): value is number => value !== null && Number.isFinite(value));
    const previous = ordered.length > 1 ? ordered[ordered.length - 2] : null;
    const previousRated = previous?.rows.map((row) => row.centipawnLoss).filter((value): value is number => value !== null && Number.isFinite(value)) ?? [];
    const latestAverage = average(latestRated);
    const previousAverage = average(previousRated);
    const trend: OpeningLinePerformance["trend"] = latestAverage === null || previousAverage === null ? "insufficient"
      : latestAverage < previousAverage - 10 ? "improving"
      : latestAverage > previousAverage + 10 ? "declining" : "stable";
    return {
      lineId, label: latest.label, color: latest.color, reviews: ordered.length,
      ratedMoves: rated.length, averageLoss: average(rated),
      criticalMoves: allRows.filter((row) => row.grade === "mistake" || row.grade === "blunder").length,
      latestAt: latest.completedAt, previousAverageLoss: previousAverage, trend
    };
  }).sort((a, b) => (b.averageLoss ?? -1) - (a.averageLoss ?? -1));

  const weakDecisions: OpeningWeakDecision[] = [...byDecision.entries()].map(([key, rows]) => {
    const [, ply, color] = key.split("|");
    const ratedRows = rows.filter((row) => row.centipawnLoss !== null);
    const latest = rows[rows.length - 1];
    return {
      ply: Number(ply), moveNumber: latest.moveNumber, color: color as "w" | "b",
      played: latest.actualMoveSan, engineMove: latest.bestMoveSan, grade: latest.grade,
      averageLoss: average(ratedRows.map((row) => row.centipawnLoss!)) ?? 0,
      occurrences: rows.length
    };
  }).filter((item) => item.averageLoss > 20)
    .sort((a, b) => b.averageLoss - a.averageLoss || b.occurrences - a.occurrences)
    .slice(0, 5);

  const recommendations: string[] = [];
  if (scopedRecords.length < 3) {
    recommendations.push(`Build a stronger baseline: only ${scopedRecords.length} completed opening review(s) are saved. Review at least three lines or repeat the same line to establish a trend.`);
  }
  const worstLine = linePerformance.find((line) => line.averageLoss !== null);
  if (worstLine && worstLine.averageLoss! > 50) {
    recommendations.push(`Prioritize ${worstLine.label} as ${worstLine.color === "w" ? "White" : "Black"}: its reviewed moves average ${worstLine.averageLoss} centipawns of loss.`);
  }
  const repeatedWeak = weakDecisions.find((item) => item.occurrences >= 2);
  if (repeatedWeak) {
    recommendations.push(`Revisit move ${repeatedWeak.moveNumber} (${repeatedWeak.played}) in the same repertoire line: a similar decision has appeared in ${repeatedWeak.occurrences} reviews.`);
  }
  const declining = linePerformance.filter((line) => line.trend === "declining");
  if (declining.length) recommendations.push(`${declining.length} line(s) show a higher average loss in the latest review than the previous review; repeat those lines slowly and compare candidate moves.`);
  if (!recommendations.length && scopedRecords.length) recommendations.push("No clear recurring weakness is visible in the saved engine reviews. Continue reviewing the same repertoire lines to build a reliable comparison.");
  return {
    reviews: scopedRecords.length, linesReviewed: byLine.size, ratedMoves: allRated.length,
    averageLoss: average(allRated), grades, linePerformance, weakDecisions, recommendations,
    note: "This report uses only saved Stockfish opening reviews. Trends compare consecutive review averages for the same exact move-order line; small samples and engine depth can materially affect results."
  };
}
