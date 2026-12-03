import { describe, expect, it } from "vitest";
import { parseUciBestMove, parseUciInfo } from "../extension/src/services/uci";

describe("UCI telemetry parsing", () => {
  it("parses search depth, nodes, NPS, elapsed time, score and PV", () => {
    expect(parseUciInfo("info depth 12 seldepth 18 multipv 1 score cp 34 nodes 123456 nps 98765 time 1250 pv e2e4 e7e5"))
      .toEqual({ depth: 12, seldepth: 18, multipv: 1, score: { kind: "cp", value: 34 }, nodes: 123456, nps: 98765, timeMs: 1250, pv: ["e2e4", "e7e5"] });
  });

  it("keeps malformed numeric telemetry out of the result instead of returning NaN", () => {
    const parsed = parseUciInfo("info depth nope nodes NaN nps Infinity time - score cp invalid pv e2e4");
    expect(parsed).toEqual({ pv: ["e2e4"] });
    expect(Number.isNaN(parsed?.depth)).toBe(false);
    expect(Number.isNaN(parsed?.nodes)).toBe(false);
  });

  it("parses best move and optional ponder move", () => {
    expect(parseUciBestMove("bestmove e2e4 ponder e7e5")).toEqual({ move: "e2e4", ponder: "e7e5" });
    expect(parseUciBestMove("bestmove (none)")).toEqual({ move: "(none)" });
  });

  it("ignores non-info messages", () => {
    expect(parseUciInfo("readyok")).toBeNull();
  });
});
