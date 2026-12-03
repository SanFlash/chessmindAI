import { describe, expect, it } from "vitest";
import { buildGameCommentary } from "../extension/src/services/game-commentary";
import type { MoveReview } from "../extension/src/services/game-review";

describe("game commentary", () => {
  it("explains grades with traceable move evidence", () => {
    const rows: MoveReview[] = [
      { ply: 1, moveNumber: 1, color: "w", san: "e4", grade: "best", centipawnLoss: 0, tags: ["Capture"] },
      { ply: 2, moveNumber: 1, color: "b", san: "e5", grade: "blunder", centipawnLoss: 240, tags: [] },
      { ply: 3, moveNumber: 2, color: "w", san: "Nf3", grade: "unrated", centipawnLoss: null, tags: [] }
    ];
    const result = buildGameCommentary(rows);
    expect(result[0].headline).toContain("Engine-aligned");
    expect(result[0].evidence).toEqual(["Capture", "0 cp loss"]);
    expect(result[1].severity).toBe("critical");
    expect(result[2].explanation).toContain("no comparable engine score");
  });
});
