import { describe, expect, it } from "vitest";
import { buildVariationLines } from "../extension/src/services/variation-explorer";

describe("engine variation explorer", () => {
  it("converts legal UCI principal variations to SAN and resulting FEN", () => {
    const result = buildVariationLines("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", {
      1: { depth: 12, score: { kind: "cp", value: 34 }, pv: ["e2e4", "e7e5", "g1f3"] }
    });
    expect(result[0].san).toEqual(["e4", "e5", "Nf3"]);
    expect(result[0].firstMove).toEqual({ from: "e2", to: "e4" });
    expect(result[0].resultingFen).toContain(" b KQkq ");
    expect(result[0].legal).toBe(true);
  });

  it("stops at the first illegal move and marks the line invalid", () => {
    const result = buildVariationLines("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", {
      1: { depth: 8, score: { kind: "mate", value: 3 }, pv: ["e2e5", "e7e6"] }
    });
    expect(result[0].legal).toBe(false);
    expect(result[0].san).toEqual([]);
    expect(result[0].score).toBe("M3");
  });

  it("orders lines by MultiPV rank", () => {
    const result = buildVariationLines("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", {
      2: { pv: ["d2d4"] },
      1: { pv: ["e2e4"] }
    });
    expect(result.map((line) => line.rank)).toEqual([1, 2]);
  });
});
