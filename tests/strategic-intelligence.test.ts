import { describe, expect, it } from "vitest";
import { analyzeStrategicPosition } from "../extension/src/services/strategic-intelligence";

describe("strategic intelligence", () => {
  it("identifies doubled pawns and isolated pawn structure", () => {
    const report = analyzeStrategicPosition("4k3/8/8/8/3P4/2P5/3P4/7K w - - 0 1");
    expect(report.white.pawns.doubled).toContain("d2");
    expect(report.white.pawns.isolated).toEqual([]);
    const isolated = analyzeStrategicPosition("4k3/8/8/8/8/8/P7/4K3 w - - 0 1");
    expect(isolated.white.pawns.isolated).toContain("a2");
  });

  it("counts separated pawn islands", () => {
    const report = analyzeStrategicPosition("4k3/8/8/8/8/8/P2P3P/4K3 w - - 0 1");
    expect(report.white.pawns.islands).toBe(3);
  });

  it("finds passed pawns but rejects a pawn challenged on an adjacent file", () => {
    const passed = analyzeStrategicPosition("4k3/8/8/4P3/8/8/8/4K3 w - - 0 1");
    expect(passed.white.pawns.passed).toContain("e5");
    const challenged = analyzeStrategicPosition("4k3/8/3p4/4P3/8/8/8/4K3 w - - 0 1");
    expect(challenged.white.pawns.passed).not.toContain("e5");
  });

  it("recognizes open and semi-open files and rook placement", () => {
    const report = analyzeStrategicPosition("4k3/8/8/8/8/8/8/R3K2r w - - 0 1");
    expect(report.white.openFiles).toContain("b");
    expect(report.white.rooksOnOpenFiles).toContain("a1");
    expect(report.black.rooksOnOpenFiles).toContain("h1");
  });

  it("finds a supported minor-piece outpost that enemy pawns cannot challenge", () => {
    const report = analyzeStrategicPosition("4k3/8/8/3N4/2P5/8/8/4K3 w - - 0 1");
    expect(report.white.outposts).toContain("d5");
  });

  it("reports a descriptive balance and explicit non-engine caveat", () => {
    const report = analyzeStrategicPosition("4k3/8/8/8/8/8/8/4K3 w - - 0 1");
    expect(report.balance).toBe("balanced-indicators");
    expect(report.caveat).toContain("not a positional engine score");
  });
});
