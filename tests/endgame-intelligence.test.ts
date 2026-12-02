import { describe, expect, it } from "vitest";
import { analyzeEndgame } from "../extension/src/services/endgame-intelligence";

describe("endgame intelligence", () => {
  it("classifies bare kings and identifies the draw material", () => {
    const report = analyzeEndgame("4k3/8/8/8/8/8/8/4K3 w - - 0 1");
    expect(report.phase).toBe("bare-kings");
    expect(report.notes.some(note => note.includes("cannot produce checkmate"))).toBe(true);
  });

  it("classifies king and pawn endings", () => {
    expect(analyzeEndgame("4k3/8/8/8/4P3/8/8/4K3 w - - 0 1").phase).toBe("king-and-pawn");
  });

  it("finds a passed pawn and calculates its promotion distance", () => {
    const report = analyzeEndgame("4k3/8/8/4P3/8/8/8/4K3 w - - 0 1");
    expect(report.passedPawns).toContainEqual(expect.objectContaining({ square: "e5", color: "w", promotionMoves: 3, pathClear: true }));
  });

  it("does not call a pawn passed when an enemy pawn can challenge it", () => {
    const report = analyzeEndgame("4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1");
    expect(report.passedPawns.some(pawn => pawn.square === "e5")).toBe(false);
  });

  it("detects direct opposition geometry", () => {
    const report = analyzeEndgame("8/8/8/4k3/8/4K3/8/8 w - - 0 1");
    expect(report.opposition.status).toBe("direct");
  });

  it("labels tablebase data as unavailable instead of inventing a result", () => {
    const report = analyzeEndgame("4k3/8/8/8/4P3/8/8/4K3 w - - 0 1");
    expect(report.tablebase.status).toBe("not-connected");
    expect(report.tablebase.message).toContain("does not claim tablebase");
  });

  it("classifies rook endings", () => {
    expect(analyzeEndgame("4k3/8/8/8/8/8/4R3/4K3 w - - 0 1").phase).toBe("rook");
  });
});
