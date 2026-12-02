import { describe, expect, it } from "vitest";
import { buildTrainingPlan, phaseForMove, type TrainingReviewRecord } from "../extension/src/services/training-intelligence";

const reviews: TrainingReviewRecord[] = [
  {
    id: "g1", completedAt: "2026-12-01T10:00:00.000Z", totalPlies: 6,
    moves: [
      { ply: 1, moveNumber: 1, color: "w", actualMoveSan: "e4", bestMoveSan: "d4", fen: "start-fen", grade: "mistake", centipawnLoss: 130 },
      { ply: 2, moveNumber: 1, color: "b", actualMoveSan: "e5", bestMoveSan: "e5", fen: "reply-fen", grade: "best", centipawnLoss: 0 },
      { ply: 3, moveNumber: 2, color: "w", actualMoveSan: "Nf3", bestMoveSan: "Bc4", engineLineSan: ["Bc4", "Nf6", "Nc3", "Bb4", "Nf3"], fen: "mid-fen", grade: "blunder", centipawnLoss: 240 },
      { ply: 4, moveNumber: 2, color: "b", actualMoveSan: "Nc6", bestMoveSan: "Nc6", fen: "reply2-fen", grade: "good", centipawnLoss: 30 }
    ]
  },
  {
    id: "g2", completedAt: "2026-12-02T10:00:00.000Z", totalPlies: 4,
    moves: [
      { ply: 1, moveNumber: 1, color: "w", actualMoveSan: "d4", bestMoveSan: "Nf3", fen: "fen-2", grade: "mistake", centipawnLoss: 110 },
      { ply: 2, moveNumber: 1, color: "b", actualMoveSan: "d5", bestMoveSan: "d5", fen: "fen-3", grade: "best", centipawnLoss: 0 },
      { ply: 3, moveNumber: 2, color: "w", actualMoveSan: "c4", bestMoveSan: "e4", fen: "fen-4", grade: "inaccuracy", centipawnLoss: 70 }
    ]
  }
];

describe("training intelligence", () => {
  it("classifies game phases by move number", () => {
    expect(phaseForMove(10)).toBe("opening");
    expect(phaseForMove(11)).toBe("middlegame");
    expect(phaseForMove(30)).toBe("middlegame");
    expect(phaseForMove(31)).toBe("endgame");
  });

  it("builds recommendations and ranked exercises from reviewed evidence", () => {
    const plan = buildTrainingPlan(reviews, "w");
    expect(plan.gamesReviewed).toBe(2);
    expect(plan.movesReviewed).toBe(4);
    expect(plan.grades.mistake).toBe(2);
    expect(plan.grades.blunder).toBe(1);
    expect(plan.averageCentipawnLoss).toBe(138);
    expect(plan.recommendations.some((item) => item.id === "critical-decisions")).toBe(true);
    expect(plan.recommendations.some((item) => item.id === "phase-opening")).toBe(true);
    expect(plan.exercises[0].id).toBe("g1:3");
    expect(plan.exercises[0].engineMoveSan).toBe("Bc4");
    expect(plan.exercises[0].engineLineSan).toEqual(["Bc4", "Nf6", "Nc3", "Bb4", "Nf3"]);
    expect(plan.exercises[1].engineLineSan).toEqual(["d4"]);
  });

  it("filters reviews to the selected side", () => {
    const plan = buildTrainingPlan(reviews, "b");
    expect(plan.movesReviewed).toBe(3);
    expect(plan.grades.best).toBe(2);
    expect(plan.exercises).toHaveLength(0);
    expect(plan.averageCentipawnLoss).toBe(10);
  });

  it("does not invent metrics for an empty review history", () => {
    const plan = buildTrainingPlan([], "both");
    expect(plan.gamesReviewed).toBe(0);
    expect(plan.movesReviewed).toBe(0);
    expect(plan.averageCentipawnLoss).toBeNull();
    expect(plan.exercises).toEqual([]);
    expect(plan.recommendations[0].id).toBe("baseline-sample");
  });

  it("excludes unrated moves from centipawn averages", () => {
    const plan = buildTrainingPlan([{...reviews[0], moves: [{...reviews[0].moves[0], grade:"unrated", centipawnLoss:null}]}], "w");
    expect(plan.ratedMoves).toBe(0);
    expect(plan.averageCentipawnLoss).toBeNull();
  });
});
