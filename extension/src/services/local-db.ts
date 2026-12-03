/**
 * CHESSMIND local-first persistence.
 * IndexedDB is the primary store for structured application data. Extension
 * storage/localStorage are migration sources and compatibility fallbacks only.
 */
export const LOCAL_DB_NAME = "chessmind-local";
export const LOCAL_DB_VERSION = 1;
export const LOCAL_DB_STORE = "records";
export const LOCAL_DB_MIGRATION_KEY = "chessmind.local-db.migration.v1";

export const LEGACY_LOCAL_KEYS = [
  "chessmind.analysis.v1",
  "chessmind.opponent-corpus.v1",
  "chessmind.training-reviews.v1",
  "chessmind.coach-progress.v1",
  "chessmind.opening-practice-progress.v1",
  "chessmind.opening-reviews.v1",
  "chessmind.training-schedule.v1",
  "chessmind.strategic-decisions.v1",
  "chessmind.strategic-training-progress.v1"
] as const;

export interface LocalRecord<T = unknown> {
  key: string;
  value: T;
  updatedAt: string;
}

export interface StorageDiagnostics {
  primary: "indexeddb" | "chrome.storage.local" | "localStorage";
  migrated: boolean;
  persistent: boolean;
}

let databasePromise: Promise<IDBDatabase> | null = null;
let migrationPromise: Promise<void> | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) return Promise.reject(new Error("IndexedDB is not available in this browser context."));
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(LOCAL_DB_NAME, LOCAL_DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(LOCAL_DB_STORE)) {
        database.createObjectStore(LOCAL_DB_STORE, { keyPath: "key" });
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error ?? new Error("Could not open the local database."));
    };
    request.onblocked = () => reject(new Error("Local database upgrade is blocked by another open tab. Close other CHESSMIND tabs and retry."));
  });
  return databasePromise;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Local database request failed."));
  });
}

async function readLegacyValues(keys: readonly string[]): Promise<Record<string, unknown>> {
  const values: Record<string, unknown> = {};
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const stored = await chrome.storage.local.get([...keys]);
    for (const key of keys) if (Object.hasOwn(stored, key)) values[key] = stored[key];
    return values;
  }
  if (typeof localStorage !== "undefined") {
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      try { values[key] = JSON.parse(raw); }
      catch { values[key] = raw; }
    }
  }
  return values;
}

async function writeLegacyMarker(): Promise<void> {
  const marker = { completedAt: new Date().toISOString(), version: LOCAL_DB_VERSION };
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [LOCAL_DB_MIGRATION_KEY]: marker });
  } else if (typeof localStorage !== "undefined") {
    localStorage.setItem(LOCAL_DB_MIGRATION_KEY, JSON.stringify(marker));
  }
}

async function migrateLegacyData(database: IDBDatabase): Promise<void> {
  if (migrationPromise) return migrationPromise;
  migrationPromise = (async () => {
    const allRecords = await requestResult(database.transaction(LOCAL_DB_STORE, "readonly").objectStore(LOCAL_DB_STORE).getAll()) as LocalRecord[];
    const existing = allRecords.find((record) => record.key === LOCAL_DB_MIGRATION_KEY) as LocalRecord<{ version: number }> | undefined;
    if (existing?.value?.version === LOCAL_DB_VERSION) return;

    const legacy = await readLegacyValues(LEGACY_LOCAL_KEYS);
    const existingKeys = new Set(allRecords.map((record) => record.key));
    const tx = database.transaction(LOCAL_DB_STORE, "readwrite");
    const store = tx.objectStore(LOCAL_DB_STORE);
    const now = new Date().toISOString();
    for (const [key, value] of Object.entries(legacy)) {
      // Never overwrite a value already saved in IndexedDB.
      if (!existingKeys.has(key)) store.put({ key, value, updatedAt: now } satisfies LocalRecord);
    }
    store.put({ key: LOCAL_DB_MIGRATION_KEY, value: { version: LOCAL_DB_VERSION, completedAt: now }, updatedAt: now } satisfies LocalRecord);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Legacy data migration failed."));
      tx.onabort = () => reject(tx.error ?? new Error("Legacy data migration was aborted."));
    });
    await writeLegacyMarker();
  })().catch((error) => {
    migrationPromise = null;
    throw error;
  });
  return migrationPromise;
}

export async function initializeLocalDatabase(): Promise<void> {
  if (hasIndexedDb()) await readyDatabase();
}

async function readyDatabase(): Promise<IDBDatabase> {
  const database = await openDatabase();
  await migrateLegacyData(database);
  return database;
}

export async function getLocalValue<T>(key: string): Promise<T | null> {
  if (hasIndexedDb()) {
    const database = await readyDatabase();
    const record = await requestResult(database.transaction(LOCAL_DB_STORE, "readonly").objectStore(LOCAL_DB_STORE).get(key)) as LocalRecord<T> | undefined;
    return record?.value ?? null;
  }
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get(key);
    return (result[key] as T | undefined) ?? null;
  }
  if (typeof localStorage !== "undefined") {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    try { return JSON.parse(raw) as T; } catch { return raw as T; }
  }
  return null;
}

export async function setLocalValue<T>(key: string, value: T): Promise<void> {
  if (hasIndexedDb()) {
    const database = await readyDatabase();
    const tx = database.transaction(LOCAL_DB_STORE, "readwrite");
    tx.objectStore(LOCAL_DB_STORE).put({ key, value, updatedAt: new Date().toISOString() } satisfies LocalRecord<T>);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Local database write failed."));
      tx.onabort = () => reject(tx.error ?? new Error("Local database write was aborted."));
    });
    return;
  }
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(key, JSON.stringify(value));
    return;
  }
  throw new Error("No supported local storage is available.");
}

export async function getLocalValues(keys: readonly string[]): Promise<Record<string, unknown>> {
  const values: Record<string, unknown> = {};
  if (hasIndexedDb()) {
    const database = await readyDatabase();
    const records = await requestResult(database.transaction(LOCAL_DB_STORE, "readonly").objectStore(LOCAL_DB_STORE).getAll()) as LocalRecord[];
    const requested = new Set(keys);
    for (const record of records) if (requested.has(record.key)) values[record.key] = record.value;
    return values;
  }
  if (typeof chrome !== "undefined" && chrome.storage?.local) return chrome.storage.local.get([...keys]);
  for (const key of keys) {
    const value = await getLocalValue(key);
    if (value !== null) values[key] = value;
  }
  return values;
}

export async function setLocalValues(values: Record<string, unknown>): Promise<void> {
  if (hasIndexedDb()) {
    const database = await readyDatabase();
    const tx = database.transaction(LOCAL_DB_STORE, "readwrite");
    const store = tx.objectStore(LOCAL_DB_STORE);
    const updatedAt = new Date().toISOString();
    for (const [key, value] of Object.entries(values)) store.put({ key, value, updatedAt } satisfies LocalRecord);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Local database restore failed."));
      tx.onabort = () => reject(tx.error ?? new Error("Local database restore was aborted."));
    });
    return;
  }
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set(values);
    return;
  }
  for (const [key, value] of Object.entries(values)) await setLocalValue(key, value);
}

export async function getStorageDiagnostics(): Promise<StorageDiagnostics> {
  const primary = hasIndexedDb() ? "indexeddb" : typeof chrome !== "undefined" && chrome.storage?.local ? "chrome.storage.local" : "localStorage";
  let migrated = false;
  if (hasIndexedDb()) {
    const database = await readyDatabase();
    const marker = await requestResult(database.transaction(LOCAL_DB_STORE, "readonly").objectStore(LOCAL_DB_STORE).get(LOCAL_DB_MIGRATION_KEY)) as LocalRecord<{ version: number }> | undefined;
    migrated = marker?.value?.version === LOCAL_DB_VERSION;
  } else if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const marker = await chrome.storage.local.get(LOCAL_DB_MIGRATION_KEY);
    migrated = Boolean(marker[LOCAL_DB_MIGRATION_KEY]);
  } else if (typeof localStorage !== "undefined") migrated = Boolean(localStorage.getItem(LOCAL_DB_MIGRATION_KEY));
  let persistent = false;
  if (typeof navigator !== "undefined" && navigator.storage?.persisted) {
    try { persistent = await navigator.storage.persisted(); } catch { persistent = false; }
  }
  return { primary, migrated, persistent };
}

/** Request best-effort protection for local browser data; browsers may deny it. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try { return await navigator.storage.persist(); } catch { return false; }
}

/** Test-only reset; never call from production UI. */
export function resetLocalDatabaseConnectionForTests(): void {
  databasePromise = null;
  migrationPromise = null;
}
