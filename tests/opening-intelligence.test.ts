import { describe, expect, it } from "vitest";
import { parsePgnCorpus } from "../extension/src/services/opponent-intelligence";
import { buildOpeningInsights } from "../extension/src/services/opening-intelligence";

const corpus = `[Event "Ruy Lopez castle"]
[White "Alex"]
[Black "Morgan"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 1-0

[Event "Ruy Lopez d3"]
[White "Alex"]
[Black "Morgan"]
[Result "0-1"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. d3 Be7 0-1

[Event "Sicilian"]
[White "Morgan"]
[Black "Alex"]
[Result "1/2-1/2"]

1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 1/2-1/2
`;

describe("opening intelligence", () => {
  it("groups exact recorded opening move orders by player color", () => {
    const parsed = parsePgnCorpus(corpus);
    const insights = buildOpeningInsights(parsed.games, "Alex");
    expect(insights.games).toBe(3);
    expect(insights.whiteGames).toBe(2);
    expect(insights.blackGames).toBe(1);
    const ruy = insights.lines.find((line) => line.moves.join(" ") === "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6");
    expect(ruy).toBeDefined();
    expect(ruy?.games).toBe(2);
    expect(ruy?.wins).toBe(1);
    expect(ruy?.losses).toBe(1);
    expect(ruy?.scoreRate).toBe(50);
    expect(ruy?.frequencyPct).toBe(100);
  });

  it("builds fifth-move recall drills from repeated four-move prefixes", () => {
    const parsed = parsePgnCorpus(corpus);
    const insights = buildOpeningInsights(parsed.games, "Alex");
    const drill = insights.drills.find((item) => item.prefix.join(" ") === "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6");
    expect(drill).toBeDefined();
    expect(drill?.color).toBe("w");
    expect(drill?.games).toBe(2);
    expect(drill?.candidates).toEqual([
      { san: "d3", games: 1, percentage: 50 },
      { san: "O-O", games: 1, percentage: 50 }
    ]);
  });

  it("does not invent recall drills from a single observed game", () => {
    const parsed = parsePgnCorpus(corpus);
    const insights = buildOpeningInsights(parsed.games.slice(0, 1), "Alex");
    expect(insights.lines).toHaveLength(1);
    expect(insights.drills).toEqual([]);
  });

  it("returns an empty, explicit result for an unknown player", () => {
    const insights = buildOpeningInsights(parsePgnCorpus(corpus).games, "Nobody");
    expect(insights.games).toBe(0);
    expect(insights.lines).toEqual([]);
    expect(insights.drills).toEqual([]);
  });
});
