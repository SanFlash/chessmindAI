import { beforeEach, describe, expect, it, vi } from "vitest";
import { probeSyzygyTablebase, TablebaseProbeError } from "../extension/src/services/syzygy-tablebase";

const sample = {
  category: "win",
  dtz: 1,
  precise_dtz: 1,
  checkmate: false,
  stalemate: false,
  insufficient_material: false,
  moves: [
    { uci: "e5e6", san: "e6", category: "win", dtz: 1, zeroing: true, checkmate: false },
    { uci: "e5e7", san: "e7", category: "unknown", dtz: null, zeroing: false, checkmate: false }
  ]
};

describe("Syzygy tablebase adapter", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("normalizes a provider response and validates returned moves against chess.js", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(sample), { status: 200 }));
    const result = await probeSyzygyTablebase("k7/8/8/4P3/8/8/8/K7 w - - 0 1", fetcher);
    expect(result.outcome).toBe("win");
    expect(result.pieceCount).toBe(3);
    expect(result.moves.map(move => move.uci)).toEqual(["e5e6"]);
    expect(result.moves[0].san).toBe("e6");
    expect(fetcher).toHaveBeenCalledOnce();
    expect(String(fetcher.mock.calls[0][0])).toContain("tablebase.lichess.org/standard");
  });

  it("maps cursed wins and blessed losses to practical draws", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...sample, category: "cursed-win" }), { status: 200 }));
    expect((await probeSyzygyTablebase("k7/8/8/4P3/8/8/8/K7 w - - 0 1", fetcher)).outcome).toBe("draw");
  });

  it("rejects positions with more than seven pieces before network access", async () => {
    const fetcher = vi.fn();
    await expect(probeSyzygyTablebase("r3k2r/ppp2ppp/2n5/3pp3/3PP3/2N5/PPP2PPP/R3K2R w KQkq - 0 1", fetcher))
      .rejects.toMatchObject({ code: "unsupported-material" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects castling rights before network access", async () => {
    const fetcher = vi.fn();
    await expect(probeSyzygyTablebase("4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1", fetcher))
      .rejects.toMatchObject({ code: "castling-rights" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports positions not present in provider tables", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 404 }));
    await expect(probeSyzygyTablebase("k7/8/8/4P3/8/8/8/K7 w - - 0 1", fetcher))
      .rejects.toMatchObject({ code: "not-covered" });
  });

  it("surfaces provider rate limits", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 429 }));
    await expect(probeSyzygyTablebase("k7/8/8/4P3/8/8/8/K7 w - - 0 1", fetcher))
      .rejects.toMatchObject({ code: "rate-limited" });
  });

  it("rejects malformed provider payloads", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ category: 2, moves: [] }), { status: 200 }));
    await expect(probeSyzygyTablebase("k7/8/8/4P3/8/8/8/K7 w - - 0 1", fetcher))
      .rejects.toMatchObject({ code: "invalid-response" });
  });

  it("converts network failures into a provider error", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
    await expect(probeSyzygyTablebase("k7/8/8/4P3/8/8/8/K7 w - - 0 1", fetcher))
      .rejects.toMatchObject({ code: "provider-error" });
  });
});
