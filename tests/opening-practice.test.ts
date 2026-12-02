import { describe, expect, it } from "vitest";
import {
  EMPTY_OPENING_PRACTICE_PROGRESS,
  recordOpeningRecallAttempt
} from "../extension/src/services/opening-practice";

describe("opening recall practice", () => {
  it("accepts any recorded SAN continuation and updates accuracy and streak", () => {
    const first = recordOpeningRecallAttempt(
      EMPTY_OPENING_PRACTICE_PROGRESS, "line-a", " o-o ",
      ["O-O", "d3"], "2026-12-02T10:00:00.000Z"
    );
    expect(first.correct).toBe(true);
    expect(first.progress.attempts).toBe(1);
    expect(first.progress.correct).toBe(1);
    expect(first.progress.currentStreak).toBe(1);
    expect(first.progress.bestStreak).toBe(1);
    expect(first.progress.byDrill["line-a"]).toEqual({ attempts: 1, correct: 1 });
  });

  it("resets the current streak after an incorrect or blank answer", () => {
    const first = recordOpeningRecallAttempt(EMPTY_OPENING_PRACTICE_PROGRESS, "line-a", "e4", ["d4"], "2026-12-02");
    const second = recordOpeningRecallAttempt(first.progress, "line-a", "", ["d4"], "2026-12-02");
    expect(first.correct).toBe(false);
    expect(second.correct).toBe(false);
    expect(second.progress.attempts).toBe(2);
    expect(second.progress.correct).toBe(0);
    expect(second.progress.currentStreak).toBe(0);
    expect(second.progress.bestStreak).toBe(0);
  });

  it("keeps per-drill metrics separate and preserves best streak", () => {
    let progress = EMPTY_OPENING_PRACTICE_PROGRESS;
    progress = recordOpeningRecallAttempt(progress, "a", "d4", ["d4"], "2026-12-01").progress;
    progress = recordOpeningRecallAttempt(progress, "b", "Nf3", ["Nf3"], "2026-12-01").progress;
    progress = recordOpeningRecallAttempt(progress, "a", "c4", ["d4"], "2026-12-02").progress;
    expect(progress.bestStreak).toBe(2);
    expect(progress.currentStreak).toBe(0);
    expect(progress.byDrill.a).toEqual({ attempts: 2, correct: 1 });
    expect(progress.byDrill.b).toEqual({ attempts: 1, correct: 1 });
    expect(progress.lastAttemptAt).toBe("2026-12-02");
  });
});
