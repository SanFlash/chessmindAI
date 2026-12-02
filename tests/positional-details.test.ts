import { describe, expect, it } from "vitest";
import { analyzePositionalDetails } from "../extension/src/services/positional-details";

describe("Phase 22 positional details", () => {
  it("detects the bishop pair", () => {
    const report = analyzePositionalDetails("4k3/8/8/8/8/8/8/2B1KB1R w - - 0 1");
    expect(report.white.bishopPair).toBe(true);
    expect(report.white.bishops).toHaveLength(2);
    expect(report.black.bishopPair).toBe(false);
  });

  it("flags a bishop hemmed in by same-colour friendly pawns", () => {
    const report = analyzePositionalDetails("4k3/8/8/8/8/2P1P3/3P4/2B1K3 w - - 0 1");
    expect(report.white.badBishopCandidates).toContain("c1");
  });

  it("measures central space and advanced central pawns", () => {
    const report = analyzePositionalDetails("4k3/8/3P4/2P1P3/8/8/8/4K3 w - - 0 1");
    expect(report.white.spaceSquares).toBeGreaterThan(0);
    expect(report.white.advancedCentralPawns.length).toBeGreaterThan(0);
  });

  it("reports defended pieces and king-side pawn-file exposure", () => {
    const report = analyzePositionalDetails("4k3/8/8/8/8/8/R7/R2K3R w - - 0 1");
    expect(report.white.defendedPieces.length).toBeGreaterThan(0);
    expect(report.white.exposedKingFiles).toContain("c");
    expect(report.white.exposedKingFiles).toContain("e");
  });

  it("keeps the analysis explicitly heuristic, not engine evaluation", () => {
    const report = analyzePositionalDetails("4k3/8/8/8/8/8/8/4K3 w - - 0 1");
    expect(report.caveat).toContain("Use Stockfish");
  });
});
