import { describe, expect, it } from "vitest";
import { analyzeStrategicPlanning } from "../extension/src/services/strategic-planning";

describe("Phase 23 strategic planning", () => {
  it("returns legal pawn-break candidates with SAN notation", () => {
    const report = analyzeStrategicPlanning("4k3/8/8/3p4/2P5/8/8/4K3 w - - 0 1");
    expect(report.white.pawnBreaks.some(item => item.san === "cxd5")).toBe(true);
  });

  it("identifies an unsupported pawn attacked by an enemy pawn", () => {
    const report = analyzeStrategicPlanning("4k3/8/3p4/4P3/8/8/8/4K3 b - - 0 1");
    expect(report.black.weakPawns).toContain("d6");
  });

  it("finds a legal rook route to the opponent's second rank", () => {
    const report = analyzeStrategicPlanning("4k3/8/8/8/8/8/8/R3K2R w - - 0 1");
    expect(report.white.rookInvasions.some(item => item.san.includes("7"))).toBe(true);
  });

  it("flags undeveloped minor pieces with available legal moves", () => {
    const report = analyzeStrategicPlanning("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(report.white.improvePieces.length).toBeGreaterThan(0);
  });

  it("provides English and Hindi study prompts and a clear caveat", () => {
    const report = analyzeStrategicPlanning("4k3/8/8/8/8/8/8/4K3 w - - 0 1");
    expect(report.white.studyPrompt).toContain("White to move");
    expect(report.white.studyPromptHi).toContain("चाल");
    expect(report.caveat).toContain("Use Stockfish");
  });
});
