import { describe, expect, it } from "vitest";
import { EMPTY_COACH_PROGRESS, explainReviewedDecision, puzzleDifficulty, recordPuzzleAttempt, selectAdaptiveExercise } from "../extension/src/services/chess-coach";
import type { TrainingExercise } from "../extension/src/services/training-intelligence";

const exercise = (id: string, loss: number): TrainingExercise => ({
  id, fen: "8/8/8/8/8/8/4k3/4K3 w - - 0 1", moveNumber: 12, color: "w",
  actualMoveSan: "Kf2", engineMoveSan: "Kd2", grade: loss > 200 ? "blunder" : "mistake",
  centipawnLoss: loss, phase: "middlegame"
});

describe("chess coach", () => {
  it("maps engine-review loss to a transparent difficulty band", () => {
    expect(puzzleDifficulty(exercise("e", 100))).toBe("easy");
    expect(puzzleDifficulty(exercise("m", 101))).toBe("medium");
    expect(puzzleDifficulty(exercise("h", 201))).toBe("hard");
  });

  it("starts with easy puzzles and adapts after solved milestones", () => {
    const items = [exercise("hard", 250), exercise("medium", 150), exercise("easy", 80)];
    expect(selectAdaptiveExercise(items, EMPTY_COACH_PROGRESS)?.id).toBe("easy");
    const progressed = { ...EMPTY_COACH_PROGRESS, solved: 3 };
    expect(selectAdaptiveExercise(items, progressed)?.id).toBe("medium");
  });

  it("excludes completed puzzles and returns null when exhausted", () => {
    expect(selectAdaptiveExercise([exercise("a", 80)], EMPTY_COACH_PROGRESS, ["a"])).toBeNull();
  });

  it("records attempts and consecutive daily solve streaks", () => {
    const first = recordPuzzleAttempt(EMPTY_COACH_PROGRESS, "easy", true, "2026-12-01", "puzzle-1");
    const second = recordPuzzleAttempt(first, "medium", false, "2026-12-02");
    const third = recordPuzzleAttempt(second, "medium", true, "2026-12-02");
    expect(first.streak).toBe(1);
    expect(first.solvedExerciseIds).toEqual(["puzzle-1"]);
    expect(second.streak).toBe(1);
    expect(third.streak).toBe(2);
    expect(third.attempted).toBe(3);
    expect(third.solved).toBe(2);
    expect(third.byDifficulty.medium.attempted).toBe(2);
  });

  it("does not double count a same-day solved streak", () => {
    const first = recordPuzzleAttempt(EMPTY_COACH_PROGRESS, "easy", true, "2026-12-02");
    const second = recordPuzzleAttempt(first, "easy", true, "2026-12-02");
    expect(second.streak).toBe(1);
    expect(second.solved).toBe(2);
  });

  it("explains the source move and engine reference without claiming uniqueness", () => {
    const text = explainReviewedDecision("blunder", 240, "Qh5", "Nf3");
    expect(text).toContain("240 cp");
    expect(text).toContain("Qh5");
    expect(text).toContain("Nf3");
    expect(text).toContain("does not identify every tactical reason");
  });
});
