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

export function parseUciInfo(line: string): UciInfo | null {
  if (!line.startsWith("info ")) return null;
  const tokens = line.trim().split(/\s+/);
  const result: UciInfo = { pv: [] };
  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];
    const next = tokens[i + 1];
    if (token === "depth" && next) { result.depth = Number(next); i++; }
    else if (token === "seldepth" && next) { result.seldepth = Number(next); i++; }
    else if (token === "multipv" && next) { result.multipv = Number(next); i++; }
    else if (token === "nodes" && next) { result.nodes = Number(next); i++; }
    else if (token === "nps" && next) { result.nps = Number(next); i++; }
    else if (token === "time" && next) { result.timeMs = Number(next); i++; }
    else if (token === "score" && next && tokens[i + 2]) {
      if (next === "cp" || next === "mate") {
        result.score = { kind: next, value: Number(tokens[i + 2]) };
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
