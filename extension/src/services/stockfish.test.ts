import { describe, expect, it, vi } from "vitest";
import { StockfishEngine } from "./stockfish";

describe("StockfishEngine lifecycle", () => {
  it("initializes a UCI worker and resolves a search on bestmove", async () => {
    class FakeWorker {
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      commands: string[] = [];
      postMessage(command: string) {
        this.commands.push(command);
        if (command === "uci") queueMicrotask(() => this.onmessage?.({ data: "uciok" } as MessageEvent));
        if (command === "isready") queueMicrotask(() => this.onmessage?.({ data: "readyok" } as MessageEvent));
        if (command.startsWith("go depth")) {
          queueMicrotask(() => {
            this.onmessage?.({ data: "info depth 12 multipv 1 score cp 25 pv e2e4 e7e5" } as MessageEvent);
            this.onmessage?.({ data: "bestmove e2e4" } as MessageEvent);
          });
        }
      }
      terminate() {}
    }
    const worker = new FakeWorker();
    vi.stubGlobal("Worker", class { constructor() { return worker; } });
    const engine = new StockfishEngine("/engine/stockfish.js");
    const updates: number[] = [];
    const best = await engine.analyze(
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      12,
      1,
      (info) => updates.push(info.depth ?? 0)
    );
    expect(best).toBe("e2e4");
    expect(updates).toEqual([12]);
    expect(worker.commands).toContain("uci");
    expect(worker.commands).toContain("go depth 12");
    engine.dispose();
    vi.unstubAllGlobals();
  });
});
