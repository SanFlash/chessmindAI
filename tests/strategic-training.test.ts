import { describe, expect, it } from "vitest";
import {
  buildStrategicExercises, EMPTY_STRATEGIC_TRAINING_PROGRESS, recordStrategicTrainingAttempt,
  summarizeStrategicTrainingProgress, type StrategicTrainingProgress
} from "../extension/src/services/strategic-training";
import type { StrategicDecisionRecord } from "../extension/src/services/strategic-learning";

const startFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const records: StrategicDecisionRecord[] = [
  { id: "e4", recordedAt: "2026-12-02T10:00:00.000Z", rootFen: startFen, sideToMove: "w", moveUci: "e2e4", moveSan: "e4", category: "pawn-break", reason: "Candidate", rootScore: {kind:"cp",value:0}, candidateScore: {kind:"cp",value:20}, moverDeltaCp: 20, verdict: "stable", depth: 8 },
  { id: "d4", recordedAt: "2026-12-02T10:00:00.000Z", rootFen: startFen, sideToMove: "w", moveUci: "d2d4", moveSan: "d4", category: "pawn-break", reason: "Candidate", rootScore: {kind:"cp",value:0}, candidateScore: {kind:"cp",value:45}, moverDeltaCp: 45, verdict: "favorable", depth: 8 },
  { id: "nf3", recordedAt: "2026-12-02T10:00:00.000Z", rootFen: startFen, sideToMove: "w", moveUci: "g1f3", moveSan: "Nf3", category: "piece-development", reason: "Candidate", rootScore: {kind:"cp",value:0}, candidateScore: {kind:"cp",value:5}, moverDeltaCp: 5, verdict: "stable", depth: 8 }
];

describe("Phase 26 strategic adaptive training", () => {
  it("builds a legal-choice exercise from multiple saved candidates in one position", () => {
    const exercises = buildStrategicExercises(records);
    expect(exercises).toHaveLength(1);
    expect(exercises[0].choices).toHaveLength(3);
    expect(exercises[0].bestMoveUci).toBe("d2d4");
    expect(exercises[0].explanation).toContain("recorded candidate set");
  });

  it("does not create exercises from one candidate, mate-only rows or illegal stored moves", () => {
    expect(buildStrategicExercises([records[0]])).toHaveLength(0);
    expect(buildStrategicExercises(records.map(item => ({ ...item, moverDeltaCp: null })))).toHaveLength(0);
    expect(buildStrategicExercises(records.map((item, index) => index === 2 ? { ...item, moveUci: "a1a8", moveSan: "Ra8" } : item))).toHaveLength(0);
  });

  it("tracks correct answers, retries and streak resets", () => {
    let progress: StrategicTrainingProgress = EMPTY_STRATEGIC_TRAINING_PROGRESS;
    progress = recordStrategicTrainingAttempt(progress, "exercise", "d2d4", true, "2026-12-02T10:01:00.000Z");
    progress = recordStrategicTrainingAttempt(progress, "exercise", "e2e4", false, "2026-12-02T10:02:00.000Z");
    progress = recordStrategicTrainingAttempt(progress, "exercise", "d2d4", true, "2026-12-02T10:03:00.000Z");
    expect(progress.byExercise.exercise).toMatchObject({ attempts: 3, correct: 2, streak: 1 });
    expect(summarizeStrategicTrainingProgress(progress)).toMatchObject({
      attempts: 3, correct: 2, accuracyPercent: 67, completedExercises: 1
    });
  });
});
