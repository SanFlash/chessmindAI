import { describe, expect, it } from "vitest";
import { buildTrainingSchedule, EMPTY_TRAINING_SCHEDULE, recordScheduledAttempt } from "../extension/src/services/training-scheduler";
import type { TrainingExercise } from "../extension/src/services/training-intelligence";

const exercise = (id: string): TrainingExercise => ({
  id, fen: "start", moveNumber: 12, color: "w", actualMoveSan: "Qh5",
  engineMoveSan: "Nf3", grade: "mistake", centipawnLoss: 120, phase: "middlegame"
});

describe("spaced repetition training scheduler", () => {
  it("places unseen exercises in today's due queue", () => {
    const schedule = buildTrainingSchedule([exercise("a"), exercise("b")], EMPTY_TRAINING_SCHEDULE, "2026-12-02");
    expect(schedule.due).toHaveLength(2);
    expect(schedule.upcoming).toHaveLength(0);
  });

  it("advances successful repetitions with increasing intervals", () => {
    let state = recordScheduledAttempt(EMPTY_TRAINING_SCHEDULE, "a", 5, "2026-12-02");
    expect(state.byExercise.a.intervalDays).toBe(1);
    expect(state.byExercise.a.dueDate).toBe("2026-12-03");
    state = recordScheduledAttempt(state, "a", 4, "2026-12-03");
    expect(state.byExercise.a.intervalDays).toBe(3);
    expect(state.byExercise.a.dueDate).toBe("2026-12-06");
    const queue = buildTrainingSchedule([exercise("a")], state, "2026-12-04");
    expect(queue.upcoming[0].dueDate).toBe("2026-12-06");
  });

  it("resets the interval after a failed recall", () => {
    let state = recordScheduledAttempt(EMPTY_TRAINING_SCHEDULE, "a", 5, "2026-12-02");
    state = recordScheduledAttempt(state, "a", 1, "2026-12-03");
    expect(state.byExercise.a.repetitions).toBe(0);
    expect(state.byExercise.a.intervalDays).toBe(1);
    expect(state.byExercise.a.dueDate).toBe("2026-12-04");
  });

  it("prioritizes overdue exercises and reports daily activity", () => {
    let state = recordScheduledAttempt(EMPTY_TRAINING_SCHEDULE, "a", 5, "2026-11-28");
    state = recordScheduledAttempt(state, "b", 5, "2026-12-02");
    const queue = buildTrainingSchedule([exercise("a"), exercise("b"), exercise("c")], state, "2026-12-02");
    expect(queue.due.map((item) => item.exercise.id)).toEqual(["a", "c"]);
    expect(queue.due[0].overdueDays).toBe(3);
    expect(queue.upcoming.map((item) => item.exercise.id)).toEqual(["b"]);
    expect(queue.completedToday).toBe(1);
  });
});
