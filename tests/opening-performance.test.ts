import { describe, expect, it } from "vitest";
import { buildOpeningPerformanceReport, type OpeningReviewRecord } from "../extension/src/services/opening-performance";

function record(id: string, completedAt: string, losses: number[], lineId = "w|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6") : OpeningReviewRecord {
  return {
    id, player: "Player", lineId, label: "Ruy Lopez", color: "w", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6"],
    completedAt, depth: 12,
    rows: losses.map((loss, index) => ({
      ply: index + 1, moveNumber: Math.floor(index / 2) + 1, color: index % 2 === 0 ? "w" : "b",
      actualMoveSan: ["e4", "e5", "Nf3", "Nc6"][index] ?? "Bb5",
      bestMoveSan: ["d4", "c5", "Nc3", "Nf6"][index] ?? "Ba4",
      fen: "start", grade: loss > 200 ? "blunder" : loss > 100 ? "mistake" : loss > 50 ? "inaccuracy" : loss > 20 ? "good" : "best",
      centipawnLoss: loss, beforeScore: { kind: "cp", value: 0 }, afterScore: { kind: "cp", value: -loss }
    }))
  };
}

describe("opening performance intelligence", () => {
  it("aggregates review and grade metrics from completed engine records", () => {
    const report = buildOpeningPerformanceReport([record("a", "2026-12-01T10:00:00Z", [10, 80, 120])]);
    expect(report.reviews).toBe(1);
    expect(report.linesReviewed).toBe(1);
    expect(report.ratedMoves).toBe(3);
    expect(report.averageLoss).toBe(70);
    expect(report.grades.best).toBe(1);
    expect(report.grades.inaccuracy).toBe(1);
    expect(report.grades.mistake).toBe(1);
    expect(report.recommendations[0]).toContain("stronger baseline");
  });

  it("detects improving or declining performance on the same exact line", () => {
    const report = buildOpeningPerformanceReport([
      record("first", "2026-12-01T10:00:00Z", [100, 80]),
      record("second", "2026-12-02T10:00:00Z", [20, 10])
    ]);
    expect(report.linePerformance[0].trend).toBe("improving");
    expect(report.linePerformance[0].previousAverageLoss).toBe(90);
    expect(report.linePerformance[0].averageLoss).toBe(53);
  });

  it("flags recurring weak decisions and high-loss lines", () => {
    const report = buildOpeningPerformanceReport([
      record("first", "2026-12-01T10:00:00Z", [160, 40]),
      record("second", "2026-12-02T10:00:00Z", [140, 35])
    ]);
    expect(report.weakDecisions[0].occurrences).toBe(2);
    expect(report.recommendations.some((item) => item.includes("Prioritize Ruy Lopez"))).toBe(true);
    expect(report.recommendations.some((item) => item.includes("similar decision"))).toBe(true);
  });

  it("keeps different player profiles isolated", () => {
    const records = [record("one", "2026-12-01T10:00:00Z", [10, 20]), { ...record("two", "2026-12-02T10:00:00Z", [200, 300]), player: "Other" }];
    const report = buildOpeningPerformanceReport(records, "Player");
    expect(report.reviews).toBe(1);
    expect(report.averageLoss).toBe(15);
  });

  it("returns an honest empty baseline when no engine reviews exist", () => {
    const report = buildOpeningPerformanceReport([]);
    expect(report.reviews).toBe(0);
    expect(report.averageLoss).toBeNull();
    expect(report.linePerformance).toEqual([]);
    expect(report.weakDecisions).toEqual([]);
  });
});
