import { describe, expect, it } from "vitest";
import { collectStrategicCandidates, compareStrategicCandidates } from "../extension/src/services/strategic-comparison";

describe("Phase 24 strategic candidate comparison", () => {
  it("collects only legal moves and caps the candidate list", () => {
    const fen = "4k3/8/8/3p4/2P5/8/8/4K3 w - - 0 1";
    const candidates = collectStrategicCandidates(fen, 3);
    expect(candidates.length).toBeLessThanOrEqual(3);
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.every(item => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(item.uci))).toBe(true);
  });

  it("ranks a centipawn improvement from the moving side's perspective", async () => {
    const fen = "4k3/8/8/3p4/2P5/8/8/4K3 w - - 0 1";
    const candidates = collectStrategicCandidates(fen, 1);
    const scores = [ { kind: "cp" as const, value: 10 }, { kind: "cp" as const, value: -45 } ];
    const report = await compareStrategicCandidates(fen, candidates, 8, async () => scores.shift());
    expect(report.comparisons[0].moverDeltaCp).toBe(35);
    expect(report.comparisons[0].verdict).toBe("favorable");
  });

  it("normalizes Black's perspective correctly", async () => {
    const fen = "4k3/8/8/3p4/2P5/8/8/4K3 b - - 0 1";
    const candidates = collectStrategicCandidates(fen, 1);
    const scores = [ { kind: "cp" as const, value: -20 }, { kind: "cp" as const, value: -40 } ];
    const report = await compareStrategicCandidates(fen, candidates, 8, async () => scores.shift());
    expect(report.comparisons[0].moverDeltaCp).toBe(60);
  });

  it("does not invent a centipawn delta across mate scores", async () => {
    const fen = "4k3/8/8/3p4/2P5/8/8/4K3 w - - 0 1";
    const candidates = collectStrategicCandidates(fen, 1);
    const scores = [ { kind: "cp" as const, value: 0 }, { kind: "mate" as const, value: 3 } ];
    const report = await compareStrategicCandidates(fen, candidates, 8, async () => scores.shift());
    expect(report.comparisons[0].moverDeltaCp).toBeNull();
    expect(report.comparisons[0].verdict).toBe("mate-signal");
  });
});
