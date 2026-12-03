import { EMPTY_COACH_PROGRESS, type CoachProgress } from "./chess-coach";
import type { TrainingReviewRecord } from "./training-intelligence";
import type { SavedAnalysis } from "../types/chess";
import { getLocalValue, setLocalValue } from "./local-db";

const KEY = "chessmind.analysis.v1";

export async function saveAnalysis(data: SavedAnalysis): Promise<void> {
  await setLocalValue(KEY, data);
}

export async function loadAnalysis(): Promise<SavedAnalysis | null> {
  return await getLocalValue<SavedAnalysis>(KEY);
}

const OPPONENT_CORPUS_KEY = "chessmind.opponent-corpus.v1";

export async function saveOpponentCorpus(pgn: string): Promise<void> {
  await setLocalValue(OPPONENT_CORPUS_KEY, pgn);
}

export async function loadOpponentCorpus(): Promise<string> {
  return (await getLocalValue<string>(OPPONENT_CORPUS_KEY)) ?? "";
}

const TRAINING_REVIEWS_KEY = "chessmind.training-reviews.v1";
const MAX_TRAINING_REVIEWS = 25;

export async function saveTrainingReviews(records: TrainingReviewRecord[]): Promise<void> {
  await setLocalValue(TRAINING_REVIEWS_KEY, records.slice(-MAX_TRAINING_REVIEWS));
}

export async function loadTrainingReviews(): Promise<TrainingReviewRecord[]> {
  return (await getLocalValue<TrainingReviewRecord[]>(TRAINING_REVIEWS_KEY)) ?? [];
}

const COACH_PROGRESS_KEY = "chessmind.coach-progress.v1";

export async function saveCoachProgress(progress: CoachProgress): Promise<void> {
  await setLocalValue(COACH_PROGRESS_KEY, progress);
}

export async function loadCoachProgress(): Promise<CoachProgress | null> {
  const saved = await getLocalValue<Partial<CoachProgress>>(COACH_PROGRESS_KEY);
  if (!saved || typeof saved !== "object") return null;
  const count = (value: unknown, fallback: number) => Number.isFinite(value) ? Math.max(0, Math.floor(value as number)) : fallback;
  const byDifficulty: Partial<CoachProgress["byDifficulty"]> = saved.byDifficulty && typeof saved.byDifficulty === "object" ? saved.byDifficulty : {};
  const band = (value: unknown, fallback: { solved: number; attempted: number }) => {
    const item = value && typeof value === "object" ? value as Partial<{ solved: number; attempted: number }> : {};
    return { solved: count(item.solved, fallback.solved), attempted: count(item.attempted, fallback.attempted) };
  };
  return {
    solved: count(saved.solved, EMPTY_COACH_PROGRESS.solved),
    attempted: count(saved.attempted, EMPTY_COACH_PROGRESS.attempted),
    streak: count(saved.streak, EMPTY_COACH_PROGRESS.streak),
    lastSolvedDate: typeof saved.lastSolvedDate === "string" ? saved.lastSolvedDate : null,
    solvedExerciseIds: Array.isArray(saved.solvedExerciseIds) ? saved.solvedExerciseIds.filter((id): id is string => typeof id === "string") : [],
    byDifficulty: {
      easy: band(byDifficulty.easy, EMPTY_COACH_PROGRESS.byDifficulty.easy),
      medium: band(byDifficulty.medium, EMPTY_COACH_PROGRESS.byDifficulty.medium),
      hard: band(byDifficulty.hard, EMPTY_COACH_PROGRESS.byDifficulty.hard)
    }
  };
}

const OPENING_PRACTICE_PROGRESS_KEY = "chessmind.opening-practice-progress.v1";

export async function saveOpeningPracticeProgress(progress: import("./opening-practice").OpeningPracticeProgress): Promise<void> {
  await setLocalValue(OPENING_PRACTICE_PROGRESS_KEY, progress);
}

export async function loadOpeningPracticeProgress(): Promise<import("./opening-practice").OpeningPracticeProgress | null> {
  return await getLocalValue<import("./opening-practice").OpeningPracticeProgress>(OPENING_PRACTICE_PROGRESS_KEY);
}

const OPENING_REVIEWS_KEY = "chessmind.opening-reviews.v1";
const MAX_OPENING_REVIEWS = 100;

export async function saveOpeningReviews(records: import("./opening-performance").OpeningReviewRecord[]): Promise<void> {
  await setLocalValue(OPENING_REVIEWS_KEY, records.slice(-MAX_OPENING_REVIEWS));
}

export async function loadOpeningReviews(): Promise<import("./opening-performance").OpeningReviewRecord[]> {
  return (await getLocalValue<import("./opening-performance").OpeningReviewRecord[]>(OPENING_REVIEWS_KEY)) ?? [];
}

const TRAINING_SCHEDULE_KEY = "chessmind.training-schedule.v1";

export async function saveTrainingSchedule(progress: import("./training-scheduler").TrainingScheduleProgress): Promise<void> {
  await setLocalValue(TRAINING_SCHEDULE_KEY, progress);
}

export async function loadTrainingSchedule(): Promise<import("./training-scheduler").TrainingScheduleProgress> {
  return (await getLocalValue<import("./training-scheduler").TrainingScheduleProgress>(TRAINING_SCHEDULE_KEY)) ?? { byExercise: {} };
}

const STRATEGIC_DECISIONS_KEY = "chessmind.strategic-decisions.v1";
const MAX_SAVED_STRATEGIC_DECISIONS = 500;

export async function saveStrategicDecisions(records: import("./strategic-learning").StrategicDecisionRecord[]): Promise<void> {
  await setLocalValue(STRATEGIC_DECISIONS_KEY, records.slice(-MAX_SAVED_STRATEGIC_DECISIONS));
}

export async function loadStrategicDecisions(): Promise<import("./strategic-learning").StrategicDecisionRecord[]> {
  const records = await getLocalValue<unknown>(STRATEGIC_DECISIONS_KEY);
  return Array.isArray(records) ? records as import("./strategic-learning").StrategicDecisionRecord[] : [];
}

const STRATEGIC_TRAINING_PROGRESS_KEY = "chessmind.strategic-training-progress.v1";

export async function saveStrategicTrainingProgress(progress: import("./strategic-training").StrategicTrainingProgress): Promise<void> {
  await setLocalValue(STRATEGIC_TRAINING_PROGRESS_KEY, progress);
}

export async function loadStrategicTrainingProgress(): Promise<import("./strategic-training").StrategicTrainingProgress> {
  const progress = await getLocalValue<unknown>(STRATEGIC_TRAINING_PROGRESS_KEY);
  return progress && typeof progress === "object" && "byExercise" in progress
    ? progress as import("./strategic-training").StrategicTrainingProgress
    : { byExercise: {} };
}
