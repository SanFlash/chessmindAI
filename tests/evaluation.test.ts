import { describe, expect, it } from "vitest";
import { formatWhiteScore, scoreFromWhitePerspective } from "../extension/src/services/evaluation";

describe("evaluation perspective normalization", () => {
  const whiteToMove = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const blackToMove = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1";

  it("keeps white-to-move centipawn scores", () => {
    expect(scoreFromWhitePerspective({ kind: "cp", value: 125 }, whiteToMove)).toEqual({ kind: "cp", value: 125 });
    expect(formatWhiteScore({ kind: "cp", value: 125 }, whiteToMove)).toBe("+1.25");
  });

  it("inverts black-to-move scores into White perspective", () => {
    expect(scoreFromWhitePerspective({ kind: "cp", value: 80 }, blackToMove)).toEqual({ kind: "cp", value: -80 });
    expect(formatWhiteScore({ kind: "cp", value: 80 }, blackToMove)).toBe("-0.80");
  });

  it("inverts mate scores without converting them to centipawns", () => {
    expect(formatWhiteScore({ kind: "mate", value: 3 }, blackToMove)).toBe("M-3");
  });

  it("handles absent scores", () => {
    expect(formatWhiteScore(undefined, whiteToMove)).toBe("—");
  });
});
