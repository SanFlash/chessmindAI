import { describe, expect, it } from "vitest";
import { reviewOpeningMove } from "../extension/src/services/opening-preparation";

describe("engine-verified opening preparation", () => {
  it("classifies a White repertoire move against evaluations before and after", () => {
    const row = reviewOpeningMove({
      ply: 1, moveNumber: 1, color: "w", actualMoveSan: "e4",
      bestMoveSan: "d4", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      beforeScore: { kind: "cp", value: 20 },
      afterScore: { kind: "cp", value: -85 }
    });
    expect(row.actualMoveSan).toBe("e4");
    expect(row.bestMoveSan).toBe("d4");
    expect(row.centipawnLoss).toBe(105);
    expect(row.grade).toBe("mistake");
  });

  it("measures Black's loss from Black's perspective", () => {
    const row = reviewOpeningMove({
      ply: 2, moveNumber: 1, color: "b", actualMoveSan: "e5",
      bestMoveSan: "c5", fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
      beforeScore: { kind: "cp", value: 80 },
      afterScore: { kind: "cp", value: 145 }
    });
    expect(row.centipawnLoss).toBe(65);
    expect(row.grade).toBe("inaccuracy");
  });

  it("keeps a move unrated if an engine score is missing", () => {
    const row = reviewOpeningMove({
      ply: 1, moveNumber: 1, color: "w", actualMoveSan: "e4",
      bestMoveSan: null, fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      beforeScore: undefined, afterScore: { kind: "cp", value: 0 }
    });
    expect(row.grade).toBe("unrated");
    expect(row.centipawnLoss).toBeNull();
  });

  it("rejects a SAN move that is illegal in the supplied position", () => {
    expect(() => reviewOpeningMove({
      ply: 1, moveNumber: 1, color: "w", actualMoveSan: "Qh5",
      bestMoveSan: null, fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      beforeScore: { kind: "cp", value: 0 }, afterScore: { kind: "cp", value: 0 }
    })).toThrow();
  });
});
