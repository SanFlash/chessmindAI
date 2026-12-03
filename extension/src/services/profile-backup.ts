export const PROFILE_BACKUP_VERSION = 1;
export const PROFILE_STORAGE_KEYS = [
  "chessmind.analysis.v1",
  "chessmind.opponent-corpus.v1",
  "chessmind.training-reviews.v1",
  "chessmind.coach-progress.v1",
  "chessmind.opening-practice-progress.v1",
  "chessmind.opening-reviews.v1",
  "chessmind.training-schedule.v1",
  "chessmind.strategic-decisions.v1",
  "chessmind.strategic-training-progress.v1",
  "chessmind.preferences.v1"
] as const;

export interface ProfileBackup {
  schema: "chessmind-profile";
  version: typeof PROFILE_BACKUP_VERSION;
  exportedAt: string;
  data: Record<string, unknown>;
}

export function createProfileBackup(data: Record<string, unknown>, exportedAt = new Date().toISOString()): ProfileBackup {
  const safeData: Record<string, unknown> = {};
  for (const key of PROFILE_STORAGE_KEYS) if (Object.hasOwn(data, key)) safeData[key] = data[key];
  return { schema: "chessmind-profile", version: PROFILE_BACKUP_VERSION, exportedAt, data: safeData };
}

export function parseProfileBackup(input: unknown): ProfileBackup {
  if (!input || typeof input !== "object") throw new Error("Backup must be a JSON object.");
  const value = input as Partial<ProfileBackup>;
  if (value.schema !== "chessmind-profile") throw new Error("This file is not a CHESSMIND AI profile backup.");
  if (value.version !== PROFILE_BACKUP_VERSION) throw new Error("Unsupported profile backup version.");
  if (!value.data || typeof value.data !== "object" || Array.isArray(value.data)) throw new Error("Backup data is missing or invalid.");
  const data: Record<string, unknown> = {};
  for (const key of PROFILE_STORAGE_KEYS) if (Object.hasOwn(value.data, key)) data[key] = value.data[key];
  return { schema: "chessmind-profile", version: PROFILE_BACKUP_VERSION, exportedAt: typeof value.exportedAt === "string" ? value.exportedAt : "", data };
}
