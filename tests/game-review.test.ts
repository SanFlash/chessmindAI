import { describe, expect, it } from "vitest";
import { classifyMove } from "../extension/src/services/game-review";

describe("engine-backed move review classification", () => {
  it("measures loss from the moving side's perspective for White", () => {
    const result = classifyMove({
      ply: 1, moveNumber: 1, color: "w", san: "e4",
      before: { kind: "cp", value: 20 }, after: { kind: "cp", value: -85 }
    });
    expect(result.grade).toBe("mistake");
    expect(result.centipawnLoss).toBe(105);
  });

  it("measures loss from the moving side's perspective for Black", () => {
    const result = classifyMove({
      ply: 2, moveNumber: 1, color: "b", san: "e5",
      before: { kind: "cp", value: 80 }, after: { kind: "cp", value: 145 }
    });
    expect(result.centipawnLoss).toBe(65);
    expect(result.grade).toBe("inaccuracy");
  });

  it("does not invent a grade when either engine score is missing", () => {
    const result = classifyMove({
      ply: 1, moveNumber: 1, color: "w", san: "e4",
      before: { kind: "cp", value: 0 }
    });
    expect(result.grade).toBe("unrated");
    expect(result.centipawnLoss).toBeNull();
  });

  it("records verified board events", () => {
    const result = classifyMove({
      ply: 7, moveNumber: 4, color: "w", san: "exd5",
      before: { kind: "cp", value: 0 }, after: { kind: "cp", value: 0 },
      captured: true, givesCheck: true, promotion: true, isMate: true
    });
    expect(result.tags).toEqual(["Capture", "Check", "Promotion", "Checkmate"]);
  });

  it("handles mate scores without treating them as centipawns", () => {
    const result = classifyMove({
      ply: 3, moveNumber: 2, color: "w", san: "Qh5#",
      before: { kind: "mate", value: 4 }, after: { kind: "mate", value: 1 },
      isMate: true
    });
    expect(result.grade).toBe("best");
    expect(result.tags).toContain("Checkmate");
  });
});
