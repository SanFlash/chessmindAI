import type { UciScore } from "./uci";
import type { StrategicMoveComparison, StrategicComparisonReport } from "./strategic-comparison";

export type StrategicDecisionVerdict = StrategicMoveComparison["verdict"];
export type StrategicDecisionCategory = StrategicMoveComparison["candidate"]["category"];

export interface StrategicDecisionRecord {
  id: string;
  recordedAt: string;
  rootFen: string;
  sideToMove: "w" | "b";
  moveUci: string;
  moveSan: string;
  category: StrategicDecisionCategory;
  reason: string;
  rootScore: UciScore | null;
  candidateScore: UciScore | null;
  moverDeltaCp: number | null;
  verdict: StrategicDecisionVerdict;
  depth: number;
}

export interface StrategicCategorySummary {
  category: StrategicDecisionCategory;
  attempts: number;
  favorable: number;
  stable: number;
  unfavorable: number;
  mateSignals: number;
  unavailable: number;
  averageMoverDeltaCp: number | null;
}

export interface StrategicLearningReport {
  totalDecisions: number;
  categories: StrategicCategorySummary[];
  recommendations: { id: string; title: string; detail: string; evidenceCount: number; priority: "high" | "medium" | "baseline" }[];
  latest: StrategicDecisionRecord[];
}

const CATEGORIES: StrategicDecisionCategory[] = ["pawn-break", "rook-invasion", "piece-development"];
export const MAX_STRATEGIC_DECISIONS = 500;

export function decisionsFromComparison(
  rootFen: string,
  report: StrategicComparisonReport,
  recordedAt = new Date().toISOString()
): StrategicDecisionRecord[] {
  const sideToMove = rootFen.split(" ")[1] === "b" ? "b" : "w";
  return report.comparisons.map((item, index) => ({
    id: `${rootFen}|${item.candidate.uci}|${report.depth}|${report.rootScore ? `${report.rootScore.kind}:${report.rootScore.value}` : "na"}|${item.score ? `${item.score.kind}:${item.score.value}` : "na"}`,
    recordedAt,
    rootFen,
    sideToMove,
    moveUci: item.candidate.uci,
    moveSan: item.candidate.san,
    category: item.candidate.category,
    reason: item.candidate.reason,
    rootScore: report.rootScore ? { ...report.rootScore } : null,
    candidateScore: item.score ? { ...item.score } : null,
    moverDeltaCp: item.moverDeltaCp,
    verdict: item.verdict,
    depth: report.depth
  }));
}

export function appendStrategicDecisions(
  existing: StrategicDecisionRecord[],
  incoming: StrategicDecisionRecord[]
): StrategicDecisionRecord[] {
  const known = new Set(existing.map(item => item.id));
  const additions = incoming.filter(item => !known.has(item.id));
  return [...existing, ...additions].slice(-MAX_STRATEGIC_DECISIONS);
}

export function buildStrategicLearningReport(records: StrategicDecisionRecord[]): StrategicLearningReport {
  const categories = CATEGORIES.map(category => {
    const rows = records.filter(item => item.category === category);
    const numeric = rows.filter(item => item.moverDeltaCp !== null && Number.isFinite(item.moverDeltaCp));
    return {
      category,
      attempts: rows.length,
      favorable: rows.filter(item => item.verdict === "favorable").length,
      stable: rows.filter(item => item.verdict === "stable").length,
      unfavorable: rows.filter(item => item.verdict === "unfavorable").length,
      mateSignals: rows.filter(item => item.verdict === "mate-signal").length,
      unavailable: rows.filter(item => item.verdict === "unavailable").length,
      averageMoverDeltaCp: numeric.length
        ? Math.round(numeric.reduce((sum, item) => sum + item.moverDeltaCp!, 0) / numeric.length)
        : null
    };
  });
  const recommendations: StrategicLearningReport["recommendations"] = categories
    .filter(item => item.unfavorable >= 2)
    .sort((a, b) => b.unfavorable - a.unfavorable)
    .map(item => ({
      id: `review-${item.category}`,
      title: `Revisit ${item.category.replaceAll("-", " ")} decisions`,
      detail: `${item.unfavorable} of ${item.attempts} saved ${item.category.replaceAll("-", " ")} candidate comparison(s) showed an adverse engine shift. Replay these positions and calculate the opponent's strongest reply.`,
      evidenceCount: item.unfavorable,
      priority: item.unfavorable >= 4 ? "high" as const : "medium" as const
    }));
  if (!recommendations.length && records.length < 6) {
    recommendations.push({
      id: "build-strategic-sample",
      title: "Build a strategic review baseline",
      detail: `You have ${records.length} saved strategic decision(s). Save comparisons from more reviewed positions before treating any category as a recurring weakness.`,
      evidenceCount: records.length,
      priority: "baseline"
    });
  }
  if (!recommendations.length && records.length >= 6) {
    recommendations.push({
      id: "balanced-strategic-review",
      title: "Keep comparing candidate plans",
      detail: "No category has two or more adverse engine shifts in this saved sample. Continue reviewing varied positions; this is not proof that a plan is consistently sound.",
      evidenceCount: records.length,
      priority: "baseline"
    });
  }
  return { totalDecisions: records.length, categories, recommendations, latest: [...records].slice(-8).reverse() };
}
