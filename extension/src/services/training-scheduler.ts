import type { TrainingExercise } from "./training-intelligence";

export interface ScheduledExerciseProgress {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueDate: string;
  lastReviewedAt: string | null;
  attempts: number;
  correct: number;
}

export interface TrainingScheduleProgress {
  byExercise: Record<string, ScheduledExerciseProgress>;
}

export interface ScheduledTrainingItem {
  exercise: TrainingExercise;
  dueDate: string;
  overdueDays: number;
  attempts: number;
  correct: number;
  intervalDays: number;
}

export interface TrainingSchedule {
  due: ScheduledTrainingItem[];
  upcoming: ScheduledTrainingItem[];
  totalTracked: number;
  completedToday: number;
}

export const EMPTY_TRAINING_SCHEDULE: TrainingScheduleProgress = { byExercise: {} };

function addDays(date: string, days: number): string {
  const value = new Date(date + "T00:00:00.000Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/** SM-2-inspired local scheduling. Quality 0–2 resets; 3–5 advances the interval. */
export function recordScheduledAttempt(
  current: TrainingScheduleProgress,
  exerciseId: string,
  quality: number,
  today = new Date().toISOString().slice(0, 10)
): TrainingScheduleProgress {
  const score = Math.max(0, Math.min(5, Math.round(quality)));
  const previous = current.byExercise[exerciseId] ?? {
    repetitions: 0, intervalDays: 0, easeFactor: 2.5,
    dueDate: today, lastReviewedAt: null, attempts: 0, correct: 0
  };
  const easeFactor = Math.max(1.3,
    previous.easeFactor + (0.1 - (5 - score) * (0.08 + (5 - score) * 0.02)));
  const repetitions = score < 3 ? 0 : previous.repetitions + 1;
  const intervalDays = score < 3 ? 1
    : repetitions === 1 ? 1
    : repetitions === 2 ? 3
    : Math.max(1, Math.round(previous.intervalDays * easeFactor));
  return {
    byExercise: {
      ...current.byExercise,
      [exerciseId]: {
        repetitions, intervalDays, easeFactor,
        dueDate: addDays(today, intervalDays),
        lastReviewedAt: today,
        attempts: previous.attempts + 1,
        correct: previous.correct + (score >= 3 ? 1 : 0)
      }
    }
  };
}

/** Builds due and upcoming queues from the current evidence-backed exercise set. */
export function buildTrainingSchedule(
  exercises: TrainingExercise[],
  progress: TrainingScheduleProgress,
  today = new Date().toISOString().slice(0, 10)
): TrainingSchedule {
  const due: ScheduledTrainingItem[] = [];
  const upcoming: ScheduledTrainingItem[] = [];
  let completedToday = 0;
  for (const exercise of exercises) {
    const saved = progress.byExercise[exercise.id];
    const dueDate = saved?.dueDate ?? today;
    if (saved?.lastReviewedAt === today) completedToday += 1;
    const item: ScheduledTrainingItem = {
      exercise, dueDate,
      overdueDays: Math.max(0, Math.floor((Date.parse(today + "T00:00:00Z") - Date.parse(dueDate + "T00:00:00Z")) / 86400000)),
      attempts: saved?.attempts ?? 0, correct: saved?.correct ?? 0,
      intervalDays: saved?.intervalDays ?? 0
    };
    if (dueDate <= today) due.push(item);
    else upcoming.push(item);
  }
  due.sort((a, b) => b.overdueDays - a.overdueDays || b.exercise.centipawnLoss - a.exercise.centipawnLoss);
  upcoming.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return { due, upcoming: upcoming.slice(0, 7), totalTracked: Object.keys(progress.byExercise).length, completedToday };
}
