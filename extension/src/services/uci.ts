export interface UciScore {
  kind: "cp" | "mate";
  value: number;
}
export interface UciInfo {
  depth?: number;
  seldepth?: number;
  multipv?: number;
  nodes?: number;
  nps?: number;
  timeMs?: number;
  score?: UciScore;
  pv: string[];
}
export interface UciBestMove {
  move: string;
  ponder?: string;
}

function finiteNumber(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseUciInfo(line: string): UciInfo | null {
  if (!line.startsWith("info ")) return null;
  const tokens = line.trim().split(/\s+/);
  const result: UciInfo = { pv: [] };
  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];
    const next = tokens[i + 1];
    if (token === "depth" && next) { const n = finiteNumber(next); if (n !== undefined) result.depth = n; i++; }
    else if (token === "seldepth" && next) { const n = finiteNumber(next); if (n !== undefined) result.seldepth = n; i++; }
    else if (token === "multipv" && next) { const n = finiteNumber(next); if (n !== undefined) result.multipv = n; i++; }
    else if (token === "nodes" && next) { const n = finiteNumber(next); if (n !== undefined) result.nodes = n; i++; }
    else if (token === "nps" && next) { const n = finiteNumber(next); if (n !== undefined) result.nps = n; i++; }
    else if (token === "time" && next) { const n = finiteNumber(next); if (n !== undefined) result.timeMs = n; i++; }
    else if (token === "score" && next && tokens[i + 2]) {
      if (next === "cp" || next === "mate") {
        const value = finiteNumber(tokens[i + 2]);
        if (value !== undefined) result.score = { kind: next, value };
        i += 2;
      }
    } else if (token === "pv") {
      result.pv = tokens.slice(i + 1);
      break;
    }
  }
  return result;
}

export function parseUciBestMove(line: string): UciBestMove | null {
  const match = /^bestmove\s+(\S+)(?:\s+ponder\s+(\S+))?/.exec(line.trim());
  return match ? { move: match[1], ...(match[2] ? { ponder: match[2] } : {}) } : null;
}
