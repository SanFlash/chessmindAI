import type { TrainingExercise } from "./training-intelligence";

export type PuzzleDifficulty = "easy" | "medium" | "hard";
export interface CoachProgress {
  solved: number;
  attempted: number;
  streak: number;
  lastSolvedDate: string | null;
  solvedExerciseIds: string[];
  byDifficulty: Record<PuzzleDifficulty, { solved: number; attempted: number }>;
}
export const EMPTY_COACH_PROGRESS: CoachProgress = {
  solved: 0, attempted: 0, streak: 0, lastSolvedDate: null, solvedExerciseIds: [],
  byDifficulty: {
    easy: { solved: 0, attempted: 0 },
    medium: { solved: 0, attempted: 0 },
    hard: { solved: 0, attempted: 0 }
  }
};

export function puzzleDifficulty(exercise: TrainingExercise): PuzzleDifficulty {
  if (exercise.centipawnLoss <= 100) return "easy";
  if (exercise.centipawnLoss <= 200) return "medium";
  return "hard";
}

/** Selects the next unsolved difficulty band based on demonstrated success, not an Elo claim. */
export function selectAdaptiveExercise(
  exercises: TrainingExercise[],
  progress: CoachProgress,
  excludedIds: string[] = []
): TrainingExercise | null {
  const available = exercises.filter((item) => !excludedIds.includes(item.id));
  if (!available.length) return null;
  const bands: PuzzleDifficulty[] = ["easy", "medium", "hard"];
  const preferred = progress.solved < 3 ? "easy" : progress.solved < 8 ? "medium" : "hard";
  const ordered = [preferred, ...bands.filter((band) => band !== preferred)];
  for (const band of ordered) {
    const candidate = available.find((item) => puzzleDifficulty(item) === band);
    if (candidate) return candidate;
  }
  return available[0];
}

export function recordPuzzleAttempt(
  current: CoachProgress,
  difficulty: PuzzleDifficulty,
  solved: boolean,
  date = new Date().toISOString().slice(0, 10),
  exerciseId?: string
): CoachProgress {
  const byDifficulty = {
    easy: { ...current.byDifficulty.easy },
    medium: { ...current.byDifficulty.medium },
    hard: { ...current.byDifficulty.hard }
  };
  byDifficulty[difficulty].attempted += 1;
  if (solved) byDifficulty[difficulty].solved += 1;
  let streak = current.streak;
  let lastSolvedDate = current.lastSolvedDate;
  if (solved && lastSolvedDate !== date) {
    const yesterday = new Date(date + "T00:00:00Z");
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    streak = lastSolvedDate === yesterday.toISOString().slice(0, 10) ? streak + 1 : 1;
    lastSolvedDate = date;
  }
  return {
    solved: current.solved + (solved ? 1 : 0),
    attempted: current.attempted + 1,
    streak,
    lastSolvedDate,
    solvedExerciseIds: solved && exerciseId && !current.solvedExerciseIds.includes(exerciseId) ? [...current.solvedExerciseIds, exerciseId] : current.solvedExerciseIds,
    byDifficulty
  };
}

export function explainReviewedDecision(
  grade: string,
  centipawnLoss: number,
  actualMove: string,
  engineMove: string
): string {
  const impact = centipawnLoss > 200 ? "This was a major evaluation swing" :
    centipawnLoss > 100 ? "This decision gave away a substantial advantage" :
    centipawnLoss > 50 ? "This move reduced the position's evaluation" :
    "This was a smaller engine-evaluation difference";
  return `${impact} (${centipawnLoss} cp by the review heuristic). You played ${actualMove}; the engine's principal-variation first move was ${engineMove}. Grade: ${grade}. Compare the candidate move and its continuation on the board; this short explanation does not identify every tactical reason or prove uniqueness.`;
}
