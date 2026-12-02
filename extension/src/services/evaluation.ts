import type { UciScore } from "./uci";

export function scoreFromWhitePerspective(score: UciScore | undefined, fen: string): UciScore | null {
  if (!score) return null;
  const whiteToMove = fen.trim().split(/\s+/)[1] === "w";
  return { kind: score.kind, value: whiteToMove ? score.value : -score.value };
}

export function formatWhiteScore(score: UciScore | undefined, fen: string): string {
  const normalized = scoreFromWhitePerspective(score, fen);
  if (!normalized) return "—";
  if (normalized.kind === "mate") return `M${normalized.value > 0 ? "+" : ""}${normalized.value}`;
  const pawns = normalized.value / 100;
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(2)}`;
}
