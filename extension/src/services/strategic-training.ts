import { Chess, type Square } from "chess.js";
import type { StrategicDecisionRecord } from "./strategic-learning";

export interface StrategicTrainingChoice {
  moveUci: string;
  moveSan: string;
  category: StrategicDecisionRecord["category"];
  moverDeltaCp: number;
}

export interface StrategicTrainingExercise {
  id: string;
  rootFen: string;
  sideToMove: "w" | "b";
  depth: number;
  choices: StrategicTrainingChoice[];
  bestMoveUci: string;
  evidenceCount: number;
  explanation: string;
  recordedAt: string;
}

export interface StrategicTrainingAttempt {
  attempts: number;
  correct: number;
  streak: number;
  lastAttemptAt: string;
  lastAnswerUci: string;
}

export interface StrategicTrainingProgress {
  byExercise: Record<string, StrategicTrainingAttempt>;
}

export interface StrategicTrainingSummary {
  attempts: number;
  correct: number;
  accuracyPercent: number;
  currentStreak: number;
  completedExercises: number;
}

export const EMPTY_STRATEGIC_TRAINING_PROGRESS: StrategicTrainingProgress = { byExercise: {} };

export function buildStrategicExercises(records: StrategicDecisionRecord[]): StrategicTrainingExercise[] {
  const groups = new Map<string, StrategicDecisionRecord[]>();
  for (const record of records) {
    if (record.moverDeltaCp === null || !Number.isFinite(record.moverDeltaCp)) continue;
    const key = `${record.rootFen}::${record.depth}`;
    const rows = groups.get(key) ?? [];
    if (!rows.some(item => item.moveUci === record.moveUci)) rows.push(record);
    groups.set(key, rows);
  }

  return [...groups.entries()].flatMap(([key, rows]) => {
    if (rows.length < 2) return [];
    try { new Chess(rows[0].rootFen); } catch { return []; }
    const choices: StrategicTrainingChoice[] = [];
    for (const row of rows) {
      try {
        const position = new Chess(rows[0].rootFen);
        const move = position.move({
          from: row.moveUci.slice(0, 2) as Square,
          to: row.moveUci.slice(2, 4) as Square,
          ...(row.moveUci[4] ? { promotion: row.moveUci[4] as "q" | "r" | "b" | "n" } : {})
        });
        if (move && move.san === row.moveSan) {
          choices.push({
            moveUci: row.moveUci,
            moveSan: move.san,
            category: row.category,
            moverDeltaCp: row.moverDeltaCp!
          });
        }
      } catch { /* Ignore malformed or illegal stored candidates. */ }
    }
    if (choices.length < 2) return [];
    choices.sort((a, b) => a.moveSan.localeCompare(b.moveSan));
    const best = [...choices].sort((a, b) => b.moverDeltaCp - a.moverDeltaCp)[0];
    const latest = rows.map(row => row.recordedAt).sort().at(-1) ?? "";
    return [{
      id: key,
      rootFen: rows[0].rootFen,
      sideToMove: rows[0].sideToMove,
      depth: rows[0].depth,
      choices,
      bestMoveUci: best.moveUci,
      evidenceCount: choices.length,
      explanation: `${best.moveSan} had the highest mover-perspective evaluation among these ${choices.length} saved candidates at depth ${rows[0].depth}. This is a comparison within the recorded candidate set, not proof it is the objectively best legal move.`,
      recordedAt: latest
    }];
  }).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export function recordStrategicTrainingAttempt(
  progress: StrategicTrainingProgress,
  exerciseId: string,
  answerUci: string,
  correct: boolean,
  attemptedAt = new Date().toISOString()
): StrategicTrainingProgress {
  const previous = progress.byExercise[exerciseId] ?? {
    attempts: 0, correct: 0, streak: 0, lastAttemptAt: "", lastAnswerUci: ""
  };
  return {
    byExercise: {
      ...progress.byExercise,
      [exerciseId]: {
        attempts: previous.attempts + 1,
        correct: previous.correct + (correct ? 1 : 0),
        streak: correct ? previous.streak + 1 : 0,
        lastAttemptAt: attemptedAt,
        lastAnswerUci: answerUci
      }
    }
  };
}

export function summarizeStrategicTrainingProgress(progress: StrategicTrainingProgress): StrategicTrainingSummary {
  const attempts = Object.values(progress.byExercise);
  const totalAttempts = attempts.reduce((sum, item) => sum + item.attempts, 0);
  const correct = attempts.reduce((sum, item) => sum + item.correct, 0);
  return {
    attempts: totalAttempts,
    correct,
    accuracyPercent: totalAttempts ? Math.round((correct / totalAttempts) * 100) : 0,
    currentStreak: attempts.reduce((max, item) => Math.max(max, item.streak), 0),
    completedExercises: attempts.filter(item => item.attempts > 0).length
  };
}
