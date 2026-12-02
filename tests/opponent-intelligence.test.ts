import { describe, expect, it } from "vitest";
import { parsePgnCorpus } from "../extension/src/services/opponent-intelligence";

const corpus = `[Event "Club Open"]
[Site "Local"]
[Date "2026.01.01"]
[White "Alex"]
[Black "Morgan"]
[Result "1-0"]
[ECO "C20"]
[Opening "King's Pawn Game"]

1. e4 e5 2. Nf3 Nc6 1-0

[Event "Club Open"]
[Site "Local"]
[Date "2026.02.01"]
[White "Morgan"]
[Black "Alex"]
[Result "0-1"]
[ECO "B20"]
[Opening "Sicilian Defense"]

1. e4 c5 2. Nf3 d6 0-1

[Event "Club Open"]
[Site "Local"]
[Date "2026.03.01"]
[White "Alex"]
[Black "Morgan"]
[Result "1/2-1/2"]
[ECO "C20"]
[Opening "King's Pawn Game"]

1. e4 e5 2. Nf3 Nc6 1/2-1/2
`;

describe("opponent intelligence PGN corpus", () => {
  it("extracts named-player results, color splits, openings and first moves", () => {
    const result = parsePgnCorpus(corpus);
    const alex = result.reports.find((report) => report.player === "Alex")!;
    expect(result.games).toHaveLength(3);
    expect(alex.games).toBe(3);
    expect(alex.whiteGames).toBe(2);
    expect(alex.blackGames).toBe(1);
    expect(alex.wins).toBe(2);
    expect(alex.draws).toBe(1);
    expect(alex.scoreRate).toBe(83);
    expect(alex.openings[0].name).toBe("King's Pawn Game");
    expect(alex.firstMoves.white[0].move).toBe("e4");
    expect(alex.confidence).toBe("low");
  });

  it("isolates malformed games and reports them as skipped", () => {
    const result = parsePgnCorpus(corpus + "\n[Event \"Broken\"]\n[White \"A\"]\n[Black \"B\"]\n\n1. this-is-not-a-move");
    expect(result.games).toHaveLength(3);
    expect(result.skipped).toBe(1);
  });

  it("returns an empty corpus without fabricating player profiles", () => {
    expect(parsePgnCorpus(" ").reports).toEqual([]);
  });
});
