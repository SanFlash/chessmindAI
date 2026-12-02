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
