import { Chess } from "chess.js";

export const SYZYGY_TABLEBASE_ENDPOINT = "https://tablebase.lichess.org/standard";
export const SYZYGY_MAX_PIECES = 7;

export type TablebaseOutcome = "win" | "draw" | "loss" | "unknown";

export interface TablebaseMove {
  uci: string;
  san: string;
  outcome: TablebaseOutcome;
  category: string;
  dtz: number | null;
  zeroing: boolean;
  checkmate: boolean;
}

export interface TablebaseResult {
  fen: string;
  category: string;
  outcome: TablebaseOutcome;
  dtz: number | null;
  preciseDtz: number | null;
  checkmate: boolean;
  stalemate: boolean;
  insufficientMaterial: boolean;
  moves: TablebaseMove[];
  source: string;
  pieceCount: number;
}

export type TablebaseErrorCode = "unsupported-material" | "castling-rights" | "not-covered" | "rate-limited" | "provider-error" | "invalid-response";

export class TablebaseProbeError extends Error {
  constructor(public readonly code: TablebaseErrorCode, message: string) {
    super(message);
    this.name = "TablebaseProbeError";
  }
}

interface ApiMove {
  uci?: unknown;
  san?: unknown;
  category?: unknown;
  dtz?: unknown;
  zeroing?: unknown;
  checkmate?: unknown;
}

interface ApiResponse {
  category?: unknown;
  dtz?: unknown;
  precise_dtz?: unknown;
  checkmate?: unknown;
  stalemate?: unknown;
  insufficient_material?: unknown;
  moves?: unknown;
}

function normalizeOutcome(category: string): TablebaseOutcome {
  if (category === "win" || category === "syzygy-win") return "win";
  if (category === "loss" || category === "syzygy-loss") return "loss";
  // Cursed wins and blessed losses are draws under the 50-move rule.
  if (category === "draw" || category === "cursed-win" || category === "blessed-loss") return "draw";
  return "unknown";
}

function nullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseMove(fen: string, raw: ApiMove): TablebaseMove | null {
  if (typeof raw.uci !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(raw.uci)) return null;
  if (typeof raw.category !== "string") return null;
  try {
    const chess = new Chess(fen);
    const move = chess.move({
      from: raw.uci.slice(0, 2) as never,
      to: raw.uci.slice(2, 4) as never,
      ...(raw.uci[4] ? { promotion: raw.uci[4] } : {})
    });
    if (!move) return null;
    return {
      uci: raw.uci,
      san: move.san,
      category: raw.category,
      outcome: normalizeOutcome(raw.category),
      dtz: nullableNumber(raw.dtz),
      zeroing: raw.zeroing === true,
      checkmate: raw.checkmate === true
    };
  } catch {
    return null;
  }
}

export async function probeSyzygyTablebase(
  fen: string,
  fetcher: typeof fetch = fetch
): Promise<TablebaseResult> {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    throw new TablebaseProbeError("invalid-response", "The current FEN is not a valid legal chess position.");
  }

  const pieceCount = chess.board().flat().filter(Boolean).length;
  if (pieceCount > SYZYGY_MAX_PIECES) {
    throw new TablebaseProbeError("unsupported-material", `This provider supports up to ${SYZYGY_MAX_PIECES} pieces including kings; this position has ${pieceCount}.`);
  }
  if (fen.trim().split(/\s+/)[2] !== "-") {
    throw new TablebaseProbeError("castling-rights", "Tablebase probing is disabled while castling rights remain. Remove castling rights by reaching a position where castling is no longer possible.");
  }

  const url = new URL(SYZYGY_TABLEBASE_ENDPOINT);
  url.searchParams.set("fen", fen);
  let response: Response;
  try {
    response = await fetcher(url.toString(), { method: "GET", headers: { Accept: "application/json" } });
  } catch {
    throw new TablebaseProbeError("provider-error", "Could not reach the Lichess tablebase service. Check your connection and try again.");
  }

  if (response.status === 404) {
    throw new TablebaseProbeError("not-covered", "This legal position is not covered by the available standard tablebase data.");
  }
  if (response.status === 429) {
    throw new TablebaseProbeError("rate-limited", "The tablebase provider is rate-limiting requests. Wait before probing again.");
  }
  if (!response.ok) {
    throw new TablebaseProbeError("provider-error", `The tablebase provider returned HTTP ${response.status}.`);
  }

  let data: ApiResponse;
  try {
    data = await response.json() as ApiResponse;
  } catch {
    throw new TablebaseProbeError("invalid-response", "The tablebase provider returned unreadable JSON.");
  }
  if (typeof data.category !== "string" || !Array.isArray(data.moves)) {
    throw new TablebaseProbeError("invalid-response", "The provider response did not contain a recognized category and legal-move list.");
  }

  const moves = (data.moves as ApiMove[])
    .map(move => parseMove(fen, move))
    .filter((move): move is TablebaseMove => move !== null);

  return {
    fen,
    category: data.category,
    outcome: normalizeOutcome(data.category),
    dtz: nullableNumber(data.dtz),
    preciseDtz: nullableNumber(data.precise_dtz),
    checkmate: data.checkmate === true,
    stalemate: data.stalemate === true,
    insufficientMaterial: data.insufficient_material === true,
    moves,
    source: SYZYGY_TABLEBASE_ENDPOINT,
    pieceCount
  };
}
