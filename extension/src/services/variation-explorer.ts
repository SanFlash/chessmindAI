import { Chess, type PieceSymbol, type Square } from "chess.js";
import type { UciInfo } from "./uci";

export interface VariationLine {
  rank: number;
  score: string;
  depth: number | null;
  san: string[];
  uci: string[];
  firstMove: { from: Square; to: Square; promotion?: PieceSymbol } | null;
  resultingFen: string | null;
  legal: boolean;
}

/** Converts engine PVs into replayable, legality-checked variations from one exact root position. */
export function buildVariationLines(fen: string, lines: Record<number, UciInfo>): VariationLine[] {
  return Object.entries(lines)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([rank, info]) => {
      const game = new Chess(fen);
      const san: string[] = [];
      const uci: string[] = [];
      let legal = true;
      for (const token of info.pv) {
        if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(token)) { legal = false; break; }
        try {
          const move = game.move({ from: token.slice(0, 2), to: token.slice(2, 4), promotion: token[4] });
          san.push(move.san);
          uci.push(token);
        } catch {
          legal = false;
          break;
        }
      }
      const first = uci[0];
      return {
        rank: Number(rank),
        score: info.score ? `${info.score.kind === "mate" ? "M" : ""}${info.score.value}${info.score.kind === "cp" ? " cp" : ""}` : "—",
        depth: info.depth ?? null,
        san,
        uci,
        firstMove: first ? { from: first.slice(0, 2) as Square, to: first.slice(2, 4) as Square, ...(first[4] ? { promotion: first[4] as PieceSymbol } : {}) } : null,
        resultingFen: first ? (() => {
          const next = new Chess(fen);
          try { next.move({ from: first.slice(0, 2), to: first.slice(2, 4), promotion: first[4] }); return next.fen(); }
          catch { return null; }
        })() : null,
        legal: legal && san.length > 0
      };
    });
}
