import { describe, expect, it } from "vitest";
import { buildPerformanceAnalytics } from "../extension/src/services/performance-analytics";
import type { TrainingReviewRecord } from "../extension/src/services/training-intelligence";

const game = (id: string, loss: number): TrainingReviewRecord => ({
  id, completedAt: "2026-12-01T10:00:00.000Z", totalPlies: 1,
  moves: [{ ply: 1, moveNumber: 1, color: "w", actualMoveSan: "e4", bestMoveSan: "e4", fen: "start", grade: "good", centipawnLoss: loss }]
});

describe("performance analytics", () => {
  it("compares recent games with the preceding window", () => {
    const result = buildPerformanceAnalytics(Array.from({ length: 6 }, (_, i) => game(String(i), i < 5 ? 100 : 20)));
    expect(result.games).toBe(6);
    expect(result.trend).toBe("improving");
    expect(result.sampleLabel).toBe("developing");
  });
  it("does not claim a trend without both windows", () => {
    expect(buildPerformanceAnalytics([game("one", 30)]).trend).toBe("insufficient-data");
  });
});
