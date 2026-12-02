import { Chess } from "chess.js";
import { classifyMove, type MoveGrade } from "./game-review";
import type { UciScore } from "./uci";

export interface OpeningMoveEngineReview {
  ply: number;
  moveNumber: number;
  color: "w" | "b";
  actualMoveSan: string;
  bestMoveSan: string | null;
  fen: string;
  grade: MoveGrade;
  centipawnLoss: number | null;
  beforeScore: UciScore | null;
  afterScore: UciScore | null;
}

/** Compare one recorded opening move with Stockfish evaluations on both sides of that move. */
export function reviewOpeningMove(input: {
  ply: number;
  moveNumber: number;
  color: "w" | "b";
  actualMoveSan: string;
  bestMoveSan: string | null;
  fen: string;
  beforeScore: UciScore | undefined;
  afterScore: UciScore | undefined;
}): OpeningMoveEngineReview {
  const board = new Chess(input.fen);
  const applied = board.move(input.actualMoveSan);
  const review = classifyMove({
    ply: input.ply,
    moveNumber: input.moveNumber,
    color: input.color,
    san: applied.san,
    before: input.beforeScore,
    after: input.afterScore
  });
  return {
    ply: input.ply,
    moveNumber: input.moveNumber,
    color: input.color,
    actualMoveSan: applied.san,
    bestMoveSan: input.bestMoveSan,
    fen: input.fen,
    grade: review.grade,
    centipawnLoss: review.centipawnLoss,
    beforeScore: input.beforeScore ?? null,
    afterScore: input.afterScore ?? null
  };
}
