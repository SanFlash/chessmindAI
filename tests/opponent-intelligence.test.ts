import {describe,expect,it} from "vitest";
import {parsePgnCorpus,positionKey,predictObservedResponses,evaluateObservedResponseModel} from "../extension/src/services/opponent-intelligence";
const corpus=`[Event "Game 1"]
[Date "2026.01.01"]
[White "Alex"]
[Black "Morgan"]
[Result "1-0"]
[ECO "C20"]
[Opening "King's Pawn Game"]

1. e4 e5 2. Nf3 Nc6 1-0

[Event "Game 2"]
[Date "2026.02.01"]
[White "Morgan"]
[Black "Alex"]
[Result "0-1"]
[ECO "B20"]
[Opening "Sicilian Defense"]

1. e4 c5 2. Nf3 d6 0-1

[Event "Game 3"]
[Date "2026.03.01"]
[White "Alex"]
[Black "Morgan"]
[Result "1/2-1/2"]
[ECO "C20"]
[Opening "King's Pawn Game"]

1. e4 e5 2. Nf3 Nc6 1/2-1/2

[Event "Game 4"]
[Date "2026.04.01"]
[White "Alex"]
[Black "Morgan"]
[Result "0-1"]

1. d4 d5 2. c4 e6 0-1
`;
describe("opponent intelligence PGN corpus",()=>{
 it("extracts player results, color splits, openings and first moves",()=>{const r=parsePgnCorpus(corpus),a=r.reports.find(x=>x.player==="Alex")!;expect(r.games).toHaveLength(4);expect(a.games).toBe(4);expect(a.whiteGames).toBe(3);expect(a.blackGames).toBe(1);expect(a.wins).toBe(2);expect(a.draws).toBe(1);expect(a.scoreRate).toBe(63);expect(a.openings[0].name).toBe("King's Pawn Game");expect(a.firstMoves.white[0].move).toBe("e4");expect(a.confidence).toBe("low");});
 it("isolates malformed games",()=>{const r=parsePgnCorpus(corpus+'\n[Event "Broken"]\n[White "A"]\n[Black "B"]\n\n1. not-a-move');expect(r.games).toHaveLength(4);expect(r.skipped).toBe(1);});
 it("handles empty corpora",()=>expect(parsePgnCorpus(" ").reports).toEqual([]));
 it("normalizes move counters but retains side-to-move state",()=>{expect(positionKey("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toBe(positionKey("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 17 22"));expect(positionKey("8/8/8/8/8/8/4k3/4K3 b - - 0 1")).not.toBe(positionKey("8/8/8/8/8/8/4k3/4K3 w - - 0 1"));});
 it("counts selected-player responses at the exact current position",()=>{const r=parsePgnCorpus(corpus),fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",a=predictObservedResponses(r.games,"Alex",fen);expect(a.observations).toBe(3);expect(a.candidates[0].san).toBe("e4");expect(a.candidates[0].games).toBe(2);expect(a.candidates[0].percentage).toBe(67);expect(predictObservedResponses(r.games,"Morgan",fen).observations).toBe(1);});
 it("validates responses with leave-one-game-out splits and reports coverage",()=>{const r=parsePgnCorpus(corpus),m=evaluateObservedResponseModel(r.games,"Alex");expect(m.totalPlayerMoves).toBe(8);expect(m.evaluatedMoves).toBe(3);expect(m.coveragePct).toBe(37.5);expect(m.top1AccuracyPct).toBe(66.7);expect(m.candidatePositions).toBe(1);expect(m.meanLogLoss).toBeGreaterThan(0);expect(m.meanBrierScore).toBeGreaterThan(0);expect(m.note).toContain("Small validation sample");});
 it("returns zero metrics when no player games exist",()=>{const m=evaluateObservedResponseModel([],"Nobody");expect(m.evaluatedMoves).toBe(0);expect(m.coveragePct).toBe(0);expect(m.top1AccuracyPct).toBe(0);});
 it("returns no fabricated moves when no position matches",()=>{const r=parsePgnCorpus(corpus),x=predictObservedResponses(r.games,"Alex","8/8/8/8/8/8/4k3/4K3 w - - 0 1");expect(x.observations).toBe(0);expect(x.candidates).toEqual([]);});
});