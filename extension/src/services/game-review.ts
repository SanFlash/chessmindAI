import type { UciScore } from "./uci";

export type MoveGrade = "best" | "good" | "inaccuracy" | "mistake" | "blunder" | "unrated";

export interface MoveReviewInput {
  ply: number;
  moveNumber: number;
  color: "w" | "b";
  san: string;
  before?: UciScore;
  after?: UciScore;
  captured?: boolean;
  givesCheck?: boolean;
  isMate?: boolean;
  promotion?: boolean;
}

export interface MoveReview {
  ply: number;
  moveNumber: number;
  color: "w" | "b";
  san: string;
  grade: MoveGrade;
  centipawnLoss: number | null;
  tags: string[];
}

function comparableScore(score: UciScore | undefined): number | null {
  if (!score || !Number.isFinite(score.value)) return null;
  if (score.kind === "cp") return score.value;
  const distance = Math.min(Math.abs(score.value), 1000);
  return Math.sign(score.value || 1) * (100000 - distance * 100);
}

/**
 * Compares engine evaluations from White's perspective, then measures the
 * change from the moving side's perspective. These thresholds are practical
 * heuristics, not official FIDE or engine-defined classifications.
 */
export function classifyMove(input: MoveReviewInput): MoveReview {
  const before = comparableScore(input.before);
  const after = comparableScore(input.after);
  const moverSign = input.color === "w" ? 1 : -1;
  const rawLoss = before === null || after === null ? null : before * moverSign - after * moverSign;
  const centipawnLoss = rawLoss === null ? null : Math.max(0, Math.round(rawLoss));

  let grade: MoveGrade = "unrated";
  if (centipawnLoss !== null) {
    if (centipawnLoss <= 20) grade = "best";
    else if (centipawnLoss <= 50) grade = "good";
    else if (centipawnLoss <= 100) grade = "inaccuracy";
    else if (centipawnLoss <= 200) grade = "mistake";
    else grade = "blunder";
  }

  const tags: string[] = [];
  if (input.captured) tags.push("Capture");
  if (input.givesCheck) tags.push("Check");
  if (input.promotion) tags.push("Promotion");
  if (input.isMate) tags.push("Checkmate");

  return {
    ply: input.ply,
    moveNumber: input.moveNumber,
    color: input.color,
    san: input.san,
    grade,
    centipawnLoss,
    tags
  };
}
