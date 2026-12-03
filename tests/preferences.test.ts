import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getPreferenceSyncStatus,
  isPreferenceSyncEnabled,
  loadUserPreferences,
  saveUserPreferences,
  setPreferenceSyncEnabled
} from "../extension/src/services/preferences";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear()
  };
}

describe("browser-native preference sync", () => {
  let remote: Record<string, unknown>;

  beforeEach(() => {
    remote = {};
    const localValues: Record<string, unknown> = {};
    const local = {
      get: async (keys: string | string[]) => {
        const selected = Array.isArray(keys) ? keys : [keys];
        return Object.fromEntries(selected.filter((key) => key in localValues).map((key) => [key, localValues[key]]));
      },
      set: async (items: Record<string, unknown>) => { Object.assign(localValues, items); }
    };
    const sync = {
      get: async (key: string) => ({ ...(key in remote ? { [key]: remote[key] } : {}) }),
      set: async (items: Record<string, unknown>) => { Object.assign(remote, items); }
    };
    vi.stubGlobal("indexedDB", undefined);
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("chrome", {
      storage: {
        local,
        sync,
        onChanged: { addListener: vi.fn(), removeListener: vi.fn() }
      }
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("keeps sync disabled until the user explicitly opts in", async () => {
    expect(await isPreferenceSyncEnabled()).toBe(false);
    expect(await getPreferenceSyncStatus()).toEqual({ available: true, enabled: false });
  });

  it("syncs only the compact preference object after opt-in", async () => {
    await saveUserPreferences({ depth: 18, multiPv: 4, explanationLanguage: "hi" }, false);
    await setPreferenceSyncEnabled(true);
    expect(await isPreferenceSyncEnabled()).toBe(true);
    expect(remote["chessmind.preferences.v1"]).toMatchObject({ depth: 18, multiPv: 4, explanationLanguage: "hi" });
    expect(Object.keys(remote)).toContain("chessmind.preferences.v1");
    expect(Object.keys(remote)).not.toContain("chessmind.training-reviews.v1");
    expect(Object.keys(remote)).not.toContain("chessmind.opponent-corpus.v1");
  });

  it("pulls a newer browser-synced preference version", async () => {
    await saveUserPreferences({ depth: 12, multiPv: 2, explanationLanguage: "en" }, false);
    remote["chessmind.preferences.v1"] = {
      depth: 20,
      multiPv: 5,
      explanationLanguage: "hi",
      updatedAt: "2099-01-01T00:00:00.000Z"
    };
    await setPreferenceSyncEnabled(true);
    const preferences = await loadUserPreferences();
    expect(preferences).toMatchObject({ depth: 20, multiPv: 5, explanationLanguage: "hi" });
  });

  it("does not expose browser sync when the API is unavailable", async () => {
    vi.stubGlobal("chrome", undefined);
    expect(await getPreferenceSyncStatus()).toEqual({ available: false, enabled: false });
    await expect(setPreferenceSyncEnabled(true)).rejects.toThrow(/unavailable/i);
  });
});
