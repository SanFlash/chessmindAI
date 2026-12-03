import { getLocalValue, setLocalValue } from "./local-db";

export const PREFERENCES_KEY = "chessmind.preferences.v1";
const SYNC_ENABLED_KEY = "chessmind.preference-sync-enabled.v1";
const MAX_SYNC_BYTES = 7_500; // keep below Chrome's 8 KiB per-item ceiling

export interface UserPreferences {
  depth: number;
  multiPv: number;
  explanationLanguage: "en" | "hi";
  updatedAt: string;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  depth: 15,
  multiPv: 3,
  explanationLanguage: "en",
  updatedAt: new Date(0).toISOString()
};

function syncArea(): typeof chrome.storage.sync | null {
  if (typeof chrome !== "undefined" && chrome.storage?.sync) return chrome.storage.sync;
  return null;
}

export function isBrowserSyncAvailable(): boolean {
  return Boolean(syncArea());
}

export async function isPreferenceSyncEnabled(): Promise<boolean> {
  return (await getLocalValue<boolean>(SYNC_ENABLED_KEY)) === true;
}

async function readRemotePreferences(): Promise<UserPreferences | null> {
  const area = syncArea();
  if (!area) return null;
  const result = await area.get(PREFERENCES_KEY);
  const value = result[PREFERENCES_KEY] as UserPreferences | undefined;
  if (!value || typeof value !== "object") return null;
  if (!Number.isFinite(value.depth) || !Number.isFinite(value.multiPv) || (value.explanationLanguage !== "en" && value.explanationLanguage !== "hi")) return null;
  return value;
}

async function writeRemotePreferences(preferences: UserPreferences): Promise<void> {
  const area = syncArea();
  if (!area) throw new Error("Built-in browser sync is unavailable in this browser. Use profile backup to transfer data.");
  const serialized = JSON.stringify(preferences);
  if (new TextEncoder().encode(serialized).byteLength > MAX_SYNC_BYTES) {
    throw new Error("Preferences exceed the safe browser-sync item size.");
  }
  await area.set({ [PREFERENCES_KEY]: preferences });
}

export async function loadUserPreferences(): Promise<UserPreferences> {
  const local = (await getLocalValue<UserPreferences>(PREFERENCES_KEY)) ?? DEFAULT_PREFERENCES;
  if (!(await isPreferenceSyncEnabled())) return local;
  const remote = await readRemotePreferences();
  if (!remote) return local;
  const selected = Date.parse(remote.updatedAt) > Date.parse(local.updatedAt) ? remote : local;
  if (selected === local) await writeRemotePreferences(local);
  else await setLocalValue(PREFERENCES_KEY, selected);
  return selected;
}

export async function saveUserPreferences(
  input: Omit<UserPreferences, "updatedAt">,
  syncEnabled: boolean
): Promise<UserPreferences> {
  const preferences: UserPreferences = { ...input, updatedAt: new Date().toISOString() };
  await setLocalValue(PREFERENCES_KEY, preferences);
  if (syncEnabled) await writeRemotePreferences(preferences);
  return preferences;
}

/** Explicit opt-in. Enabling sync uploads only the small preference object. */
export async function setPreferenceSyncEnabled(enabled: boolean): Promise<void> {
  if (enabled && !syncArea()) throw new Error("Built-in browser sync is unavailable here. Use profile backup to transfer data.");
  await setLocalValue(SYNC_ENABLED_KEY, enabled);
  if (enabled) {
    const preferences = (await getLocalValue<UserPreferences>(PREFERENCES_KEY)) ?? DEFAULT_PREFERENCES;
    const remote = await readRemotePreferences();
    if (remote && Date.parse(remote.updatedAt) > Date.parse(preferences.updatedAt)) {
      await setLocalValue(PREFERENCES_KEY, remote);
    } else {
      await writeRemotePreferences(preferences);
    }
  }
}

export async function getPreferenceSyncStatus(): Promise<{ available: boolean; enabled: boolean }> {
  return { available: isBrowserSyncAvailable(), enabled: await isPreferenceSyncEnabled() };
}

export function subscribeToPreferenceSync(onUpdate: (preferences: UserPreferences) => void): () => void {
  if (typeof chrome === "undefined" || !chrome.storage?.onChanged) return () => undefined;
  const listener = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
    if (areaName !== "sync" || !changes[PREFERENCES_KEY]?.newValue) return;
    const value = changes[PREFERENCES_KEY].newValue as UserPreferences;
    if (typeof value === "object" && Number.isFinite(value.depth) && Number.isFinite(value.multiPv) && (value.explanationLanguage === "en" || value.explanationLanguage === "hi")) {
      onUpdate(value);
      void setLocalValue(PREFERENCES_KEY, value);
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
