import { describe, expect, it } from "vitest";
import { buildAdaptiveCoachReport } from "../extension/src/services/adaptive-coach";
import type { TrainingReviewRecord } from "../extension/src/services/training-intelligence";

function review(id: string, date: string, moves: TrainingReviewRecord["moves"]): TrainingReviewRecord {
  return { id, completedAt: date, totalPlies: moves.length, moves };
}
function move(ply: number, moveNumber: number, grade: "best" | "good" | "inaccuracy" | "mistake" | "blunder" | "unrated", loss: number | null) {
  return { ply, moveNumber, color: ply % 2 ? "w" as const : "b" as const, actualMoveSan: "Nf3", bestMoveSan: "d4", fen: "start", grade, centipawnLoss: loss };
}

describe("adaptive coach report", () => {
  it("detects a weakness recurring across separate games", () => {
    const report = buildAdaptiveCoachReport([
      review("a", "2026-01-01", [move(1, 15, "blunder", 250)]),
      review("b", "2026-01-02", [move(1, 18, "mistake", 140)])
    ]);
    expect(report.nextFocus).toBe("middlegame");
    expect(report.weaknesses[0]).toMatchObject({ phase: "middlegame", affectedGames: 2, evidence: "recurring" });
    expect(report.recommendedMinutes).toBe(25);
  });

  it("compares recent performance against the previous review window", () => {
    const reports = [
      review("1", "2026-01-01", [move(1, 12, "blunder", 300)]),
      review("2", "2026-01-02", [move(1, 12, "blunder", 250)]),
      review("3", "2026-01-03", [move(1, 12, "good", 20)]),
      review("4", "2026-01-04", [move(1, 12, "good", 10)])
    ];
    expect(buildAdaptiveCoachReport(reports).trend).toBe("improving");
  });

  it("does not claim a trend without a previous rated sample", () => {
    const report = buildAdaptiveCoachReport([review("one", "2026-01-01", [move(1, 2, "unrated", null)])]);
    expect(report.trend).toBe("insufficient");
    expect(report.sampleConfidence).toBe("insufficient");
    expect(report.currentAverageLoss).toBeNull();
  });

  it("keeps grade percentages bounded and explicit", () => {
    const report = buildAdaptiveCoachReport([review("a", "2026-01-01", [
      move(1, 1, "blunder", 300), move(2, 2, "mistake", 150), move(3, 3, "inaccuracy", 80), move(4, 4, "good", 20)
    ])]);
    expect(report.gradeRates).toEqual({ blunderPct: 25, mistakePct: 25, inaccuracyPct: 25 });
  });
});
