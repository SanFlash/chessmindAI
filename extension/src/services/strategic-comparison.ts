import { Chess, type Square } from "chess.js";
import { scoreFromWhitePerspective } from "./evaluation";
import type { UciScore } from "./uci";

export interface StrategicMoveCandidate {
  uci: string;
  san: string;
  category: "pawn-break" | "rook-invasion" | "piece-development";
  reason: string;
}
export interface StrategicMoveComparison {
  candidate: StrategicMoveCandidate;
  score: UciScore | null;
  moverDeltaCp: number | null;
  verdict: "favorable" | "stable" | "unfavorable" | "mate-signal" | "unavailable";
}
export interface StrategicComparisonReport {
  rootScore: UciScore | null;
  comparisons: StrategicMoveComparison[];
  depth: number;
  caveat: string;
}

export function collectStrategicCandidates(fen: string, limit = 5): StrategicMoveCandidate[] {
  const game = new Chess(fen);
  const legal = game.moves({ verbose: true });
  const candidates: StrategicMoveCandidate[] = [];
  const add = (move: typeof legal[number], category: StrategicMoveCandidate["category"], reason: string) => {
    const uci = `${move.from}${move.to}${move.promotion ?? ""}`;
    if (!candidates.some(item => item.uci === uci)) candidates.push({ uci, san: move.san, category, reason });
  };
  for (const move of legal) {
    if (move.piece === "p" && (move.captured || legal.some(other =>
      other.piece === "p" && other.from === move.from && other.to !== move.to &&
      Math.abs(other.to.charCodeAt(0) - move.to.charCodeAt(0)) === 1
    ))) add(move, "pawn-break", "Legal pawn move selected as a structural-break candidate.");
  }
  for (const move of legal) {
    if (move.piece === "r" && Number(move.to[1]) === (game.turn() === "w" ? 7 : 2)) {
      add(move, "rook-invasion", "Legal rook move reaches the opponent's second rank.");
    }
  }
  for (const move of legal) {
    if ((move.piece === "n" || move.piece === "b") &&
      Number(move.from[1]) === (game.turn() === "w" ? 1 : 8)) {
      add(move, "piece-development", "Legal minor-piece development candidate.");
    }
  }
  return candidates.slice(0, Math.max(1, Math.min(8, limit)));
}

/** Compares a bounded set of legal strategic candidates against the root position.
 * Scores are Stockfish outputs; only centipawn-to-centipawn differences receive a numeric delta.
 */
export async function compareStrategicCandidates(
  fen: string,
  candidates: StrategicMoveCandidate[],
  depth: number,
  evaluate: (positionFen: string, depth: number) => Promise<UciScore | undefined>
): Promise<StrategicComparisonReport> {
  const root = new Chess(fen);
  const rootScoreRaw = await evaluate(fen, depth);
  const rootScore = rootScoreRaw ? scoreFromWhitePerspective(rootScoreRaw, fen) : null;
  const mover = root.turn();
  const comparisons: StrategicMoveComparison[] = [];
  for (const candidate of candidates) {
    const position = new Chess(fen);
    const move = position.move({
      from: candidate.uci.slice(0, 2) as Square,
      to: candidate.uci.slice(2, 4) as Square,
      ...(candidate.uci[4] ? { promotion: candidate.uci[4] as "q" | "r" | "b" | "n" } : {})
    });
    if (!move) continue;
    const childFen = position.fen();
    const childRaw = await evaluate(childFen, depth);
    const childScore = childRaw ? scoreFromWhitePerspective(childRaw, childFen) : null;
    if (!rootScore || !childScore) {
      comparisons.push({ candidate, score: childScore, moverDeltaCp: null, verdict: "unavailable" });
      continue;
    }
    if (rootScore.kind !== "cp" || childScore.kind !== "cp") {
      comparisons.push({ candidate, score: childScore, moverDeltaCp: null, verdict: "mate-signal" });
      continue;
    }
    const moverDeltaCp = (childScore.value - rootScore.value) * (mover === "w" ? 1 : -1);
    comparisons.push({
      candidate, score: childScore, moverDeltaCp,
      verdict: moverDeltaCp >= 30 ? "favorable" : moverDeltaCp <= -30 ? "unfavorable" : "stable"
    });
  }
  return {
    rootScore, comparisons, depth,
    caveat: "Each candidate is evaluated after the move at the selected bounded depth and compared with a separately searched root position. Search noise, horizon effects, opponent replies and mate-score transitions can affect comparisons. This is not a proof of a forced line or a strategic guarantee."
  };
}
