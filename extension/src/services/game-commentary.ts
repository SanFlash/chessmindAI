import type { MoveReview } from "./game-review";

export interface MoveCommentary {
  ply: number;
  moveLabel: string;
  headline: string;
  explanation: string;
  severity: "positive" | "neutral" | "warning" | "critical";
  evidence: string[];
}

/** Generates deterministic commentary from recorded move grades and board-event tags only. */
export function buildGameCommentary(rows: MoveReview[]): MoveCommentary[] {
  return rows.map((row) => {
    const moveLabel = `${row.moveNumber}${row.color === "w" ? "." : "…"} ${row.san}`;
    const evidence = [...row.tags];
    if (row.centipawnLoss !== null) evidence.push(`${row.centipawnLoss} cp loss`);
    const gradeCopy: Record<MoveReview["grade"], { headline: string; explanation: string; severity: MoveCommentary["severity"] }> = {
      best: { headline: "Engine-aligned decision", explanation: "The reviewed position changed by no more than the configured best-move threshold.", severity: "positive" },
      good: { headline: "Solid decision", explanation: "The move stayed within the review's good-move centipawn-loss band.", severity: "positive" },
      inaccuracy: { headline: "Accuracy opportunity", explanation: "The engine evaluation indicates a modest opportunity to improve move selection. Revisit candidate moves and forcing replies.", severity: "neutral" },
      mistake: { headline: "Important turning point", explanation: "The measured evaluation loss is in the mistake band. Compare this move with the engine's recommended continuation.", severity: "warning" },
      blunder: { headline: "Critical turning point", explanation: "The measured evaluation loss is in the blunder band. Reconstruct the position and check for missed threats or tactical replies.", severity: "critical" },
      unrated: { headline: "Insufficient engine evidence", explanation: "This move has no comparable engine score, so the review cannot assign a reliable quality judgement.", severity: "neutral" }
    };
    const copy = gradeCopy[row.grade];
    return { ply: row.ply, moveLabel, ...copy, evidence };
  });
}
