import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { parseUciBestMove, parseUciInfo } from "../extension/src/services/uci";

describe("chess.js domain foundation", () => {
  it("starts from the standard position with 20 legal moves", () => {
    const game = new Chess();
    expect(game.moves()).toHaveLength(20);
    expect(game.isGameOver()).toBe(false);
  });

  it("rejects an invalid FEN", () => {
    expect(() => new Chess("not-a-fen")).toThrow();
  });

  it("round-trips a short PGN", () => {
    const game = new Chess();
    game.move("e4");
    game.move("e5");
    game.move("Nf3");
    const restored = new Chess();
    restored.loadPgn(game.pgn());
    expect(restored.fen()).toBe(game.fen());
  });

  it("recognizes checkmate", () => {
    const game = new Chess();
    for (const move of ["f3", "e5", "g4", "Qh4#"]) game.move(move);
    expect(game.isCheckmate()).toBe(true);
  });
});

describe("UCI output parsing", () => {
  it("parses depth, MultiPV, centipawn score and principal variation", () => {
    const parsed = parseUciInfo("info depth 18 seldepth 24 multipv 2 score cp 34 nodes 12000 nps 400000 time 30 pv e2e4 e7e5");
    expect(parsed).toMatchObject({
      depth: 18,
      seldepth: 24,
      multipv: 2,
      score: { kind: "cp", value: 34 },
      pv: ["e2e4", "e7e5"]
    });
  });

  it("parses mate scores and bestmove ponder", () => {
    expect(parseUciInfo("info depth 20 score mate 3 pv f7f8q")).toMatchObject({
      score: { kind: "mate", value: 3 },
      pv: ["f7f8q"]
    });
    expect(parseUciBestMove("bestmove e2e4 ponder e7e5")).toEqual({ move: "e2e4", ponder: "e7e5" });
  });

  it("ignores unrelated UCI lines", () => {
    expect(parseUciInfo("readyok")).toBeNull();
    expect(parseUciBestMove("info depth 10")).toBeNull();
  });
});
