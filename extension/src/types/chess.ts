export type Square = string;

export interface SavedAnalysis {
  fen: string;
  pgn: string;
  updatedAt: string;
}

export interface EngineStatus {
  state: "not-configured" | "starting" | "ready" | "error";
  message: string;
}