import { describe, expect, it } from "vitest";
import { buildGameReviewReport } from "../extension/src/services/game-review-report";
import type { MoveReview } from "../extension/src/services/game-review";

const rows: MoveReview[] = [
  { ply: 1, moveNumber: 1, color: "w", san: "e4", grade: "best", centipawnLoss: 0, tags: [] },
  { ply: 2, moveNumber: 1, color: "b", san: "e5", grade: "good", centipawnLoss: 40, tags: [] },
  { ply: 3, moveNumber: 2, color: "w", san: "Nf3", grade: "mistake", centipawnLoss: 150, tags: [] },
  { ply: 4, moveNumber: 2, color: "b", san: "Nc6", grade: "unrated", centipawnLoss: null, tags: [] },
  { ply: 5, moveNumber: 3, color: "w", san: "Bb5", grade: "blunder", centipawnLoss: 300, tags: [] }
];

describe("game review report", () => {
  it("summarizes average loss, heuristic quality, grades and critical moments", () => {
    const report = buildGameReviewReport(rows);
    expect(report.totalMoves).toBe(5);
    expect(report.ratedMoves).toBe(4);
    expect(report.averageCentipawnLoss).toBe(123);
    expect(report.qualityScore).toBe(76);
    expect(report.criticalMoments).toBe(2);
    expect(report.grades.blunder).toBe(1);
    expect(report.grades.unrated).toBe(1);
  });

  it("compares White and Black independently", () => {
    const report = buildGameReviewReport(rows);
    expect(report.white.moves).toBe(3);
    expect(report.white.averageCentipawnLoss).toBe(150);
    expect(report.black.moves).toBe(2);
    expect(report.black.averageCentipawnLoss).toBe(40);
  });

  it("returns the three largest losses in descending order", () => {
    expect(buildGameReviewReport(rows).biggestLosses.map((row) => row.centipawnLoss)).toEqual([300, 150, 40]);
  });

  it("does not fabricate a score for unrated games", () => {
    const report = buildGameReviewReport([{ ...rows[3], ply: 1 }]);
    expect(report.qualityScore).toBeNull();
    expect(report.averageCentipawnLoss).toBeNull();
  });
});
