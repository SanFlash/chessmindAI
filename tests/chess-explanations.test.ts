import { describe, expect, it } from "vitest";
import { explainPrincipalVariation } from "../extension/src/services/chess-explanations";

const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Stockfish principal-variation explanations", () => {
  it("explains a legal central development move and continuation", () => {
    const result = explainPrincipalVariation({
      fen: start, pv: ["e2e4", "e7e5", "g1f3"], rank: 1, depth: 15,
      score: { kind: "cp", value: 32 }
    });
    expect(result?.moveSan).toBe("e4");
    expect(result?.facts.some((fact) => fact.kind === "center")).toBe(true);
    expect(result?.continuation).toEqual(["e4", "e5", "Nf3"]);
    expect(result?.source).toBe("stockfish-pv-and-legal-board-facts");
    expect(result?.caveat).toContain("does not expose Stockfish's internal reasoning");
  });

  it("identifies a check delivered by the principal move", () => {
    const fen = "4k3/8/8/8/8/8/4R3/4K3 w - - 0 1";
    const result = explainPrincipalVariation({ fen, pv: ["e2e8"], rank: 1 });
    expect(result?.facts.some((fact) => fact.kind === "check" || fact.kind === "mate")).toBe(true);
  });

  it("provides Hindi explanations when requested", () => {
    const result = explainPrincipalVariation({ fen: start, pv: ["e2e4"], rank: 1, language: "hi" });
    expect(result?.summary).toContain("Stockfish");
    expect(result?.caveat).toContain("आंतरिक reasoning");
  });

  it("rejects missing or illegal principal moves", () => {
    expect(explainPrincipalVariation({ fen: start, pv: [], rank: 1 })).toBeNull();
    expect(explainPrincipalVariation({ fen: start, pv: ["e2e5"], rank: 1 })).toBeNull();
  });
});
