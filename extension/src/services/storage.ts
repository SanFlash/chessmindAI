import type { CoachProgress } from "./chess-coach";
import type { TrainingReviewRecord } from "./training-intelligence";
import type { SavedAnalysis } from "../types/chess";

const KEY = "chessmind.analysis.v1";

export async function saveAnalysis(data: SavedAnalysis): Promise<void> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [KEY]: data });
    return;
  }
  localStorage.setItem(KEY, JSON.stringify(data));
}

export async function loadAnalysis(): Promise<SavedAnalysis | null> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(KEY);
    return (result[KEY] as SavedAnalysis | undefined) ?? null;
  }
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as SavedAnalysis) : null;
}

const OPPONENT_CORPUS_KEY = "chessmind.opponent-corpus.v1";

export async function saveOpponentCorpus(pgn: string): Promise<void> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [OPPONENT_CORPUS_KEY]: pgn });
    return;
  }
  localStorage.setItem(OPPONENT_CORPUS_KEY, pgn);
}

export async function loadOpponentCorpus(): Promise<string> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(OPPONENT_CORPUS_KEY);
    return (result[OPPONENT_CORPUS_KEY] as string | undefined) ?? "";
  }
  return localStorage.getItem(OPPONENT_CORPUS_KEY) ?? "";
}

const TRAINING_REVIEWS_KEY = "chessmind.training-reviews.v1";
const MAX_TRAINING_REVIEWS = 25;

export async function saveTrainingReviews(records: TrainingReviewRecord[]): Promise<void> {
  const bounded = records.slice(-MAX_TRAINING_REVIEWS);
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [TRAINING_REVIEWS_KEY]: bounded });
    return;
  }
  localStorage.setItem(TRAINING_REVIEWS_KEY, JSON.stringify(bounded));
}

export async function loadTrainingReviews(): Promise<TrainingReviewRecord[]> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(TRAINING_REVIEWS_KEY);
    return (result[TRAINING_REVIEWS_KEY] as TrainingReviewRecord[] | undefined) ?? [];
  }
  const raw = localStorage.getItem(TRAINING_REVIEWS_KEY);
  return raw ? (JSON.parse(raw) as TrainingReviewRecord[]) : [];
}


const COACH_PROGRESS_KEY = "chessmind.coach-progress.v1";

export async function saveCoachProgress(progress: CoachProgress): Promise<void> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [COACH_PROGRESS_KEY]: progress });
    return;
  }
  localStorage.setItem(COACH_PROGRESS_KEY, JSON.stringify(progress));
}

export async function loadCoachProgress(): Promise<CoachProgress | null> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(COACH_PROGRESS_KEY);
    return (result[COACH_PROGRESS_KEY] as CoachProgress | undefined) ?? null;
  }
  const raw = localStorage.getItem(COACH_PROGRESS_KEY);
  return raw ? (JSON.parse(raw) as CoachProgress) : null;
}


const OPENING_PRACTICE_PROGRESS_KEY = "chessmind.opening-practice-progress.v1";

export async function saveOpeningPracticeProgress(progress: import("./opening-practice").OpeningPracticeProgress): Promise<void> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [OPENING_PRACTICE_PROGRESS_KEY]: progress });
    return;
  }
  localStorage.setItem(OPENING_PRACTICE_PROGRESS_KEY, JSON.stringify(progress));
}

export async function loadOpeningPracticeProgress(): Promise<import("./opening-practice").OpeningPracticeProgress | null> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(OPENING_PRACTICE_PROGRESS_KEY);
    return (result[OPENING_PRACTICE_PROGRESS_KEY] as import("./opening-practice").OpeningPracticeProgress | undefined) ?? null;
  }
  const raw = localStorage.getItem(OPENING_PRACTICE_PROGRESS_KEY);
  return raw ? JSON.parse(raw) as import("./opening-practice").OpeningPracticeProgress : null;
}


const OPENING_REVIEWS_KEY = "chessmind.opening-reviews.v1";
const MAX_OPENING_REVIEWS = 100;

export async function saveOpeningReviews(records: import("./opening-performance").OpeningReviewRecord[]): Promise<void> {
  const bounded = records.slice(-MAX_OPENING_REVIEWS);
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [OPENING_REVIEWS_KEY]: bounded });
    return;
  }
  localStorage.setItem(OPENING_REVIEWS_KEY, JSON.stringify(bounded));
}

export async function loadOpeningReviews(): Promise<import("./opening-performance").OpeningReviewRecord[]> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(OPENING_REVIEWS_KEY);
    return (result[OPENING_REVIEWS_KEY] as import("./opening-performance").OpeningReviewRecord[] | undefined) ?? [];
  }
  const raw = localStorage.getItem(OPENING_REVIEWS_KEY);
  return raw ? JSON.parse(raw) as import("./opening-performance").OpeningReviewRecord[] : [];
}


const TRAINING_SCHEDULE_KEY = "chessmind.training-schedule.v1";

export async function saveTrainingSchedule(progress: import("./training-scheduler").TrainingScheduleProgress): Promise<void> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [TRAINING_SCHEDULE_KEY]: progress });
    return;
  }
  localStorage.setItem(TRAINING_SCHEDULE_KEY, JSON.stringify(progress));
}

export async function loadTrainingSchedule(): Promise<import("./training-scheduler").TrainingScheduleProgress> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(TRAINING_SCHEDULE_KEY);
    return (result[TRAINING_SCHEDULE_KEY] as import("./training-scheduler").TrainingScheduleProgress | undefined) ?? { byExercise: {} };
  }
  const raw = localStorage.getItem(TRAINING_SCHEDULE_KEY);
  return raw ? JSON.parse(raw) as import("./training-scheduler").TrainingScheduleProgress : { byExercise: {} };
}


const STRATEGIC_DECISIONS_KEY = "chessmind.strategic-decisions.v1";
const MAX_SAVED_STRATEGIC_DECISIONS = 500;

export async function saveStrategicDecisions(records: import("./strategic-learning").StrategicDecisionRecord[]): Promise<void> {
  const bounded = records.slice(-MAX_SAVED_STRATEGIC_DECISIONS);
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [STRATEGIC_DECISIONS_KEY]: bounded });
    return;
  }
  localStorage.setItem(STRATEGIC_DECISIONS_KEY, JSON.stringify(bounded));
}

export async function loadStrategicDecisions(): Promise<import("./strategic-learning").StrategicDecisionRecord[]> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(STRATEGIC_DECISIONS_KEY);
    const records = result[STRATEGIC_DECISIONS_KEY];
    return Array.isArray(records) ? records as import("./strategic-learning").StrategicDecisionRecord[] : [];
  }
  const raw = localStorage.getItem(STRATEGIC_DECISIONS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as import("./strategic-learning").StrategicDecisionRecord[] : [];
  } catch {
    return [];
  }
}


const STRATEGIC_TRAINING_PROGRESS_KEY = "chessmind.strategic-training-progress.v1";

export async function saveStrategicTrainingProgress(progress: import("./strategic-training").StrategicTrainingProgress): Promise<void> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [STRATEGIC_TRAINING_PROGRESS_KEY]: progress });
    return;
  }
  localStorage.setItem(STRATEGIC_TRAINING_PROGRESS_KEY, JSON.stringify(progress));
}

export async function loadStrategicTrainingProgress(): Promise<import("./strategic-training").StrategicTrainingProgress> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(STRATEGIC_TRAINING_PROGRESS_KEY);
    return (result[STRATEGIC_TRAINING_PROGRESS_KEY] as import("./strategic-training").StrategicTrainingProgress | undefined) ?? { byExercise: {} };
  }
  const raw = localStorage.getItem(STRATEGIC_TRAINING_PROGRESS_KEY);
  if (!raw) return { byExercise: {} };
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && "byExercise" in parsed
      ? parsed as import("./strategic-training").StrategicTrainingProgress
      : { byExercise: {} };
  } catch {
    return { byExercise: {} };
  }
}
