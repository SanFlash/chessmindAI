import { describe, expect, it, vi } from "vitest";
import { StockfishEngine } from "../extension/src/services/stockfish";

class FakeWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  commands: string[] = [];
  terminated = false;

  postMessage(command: string): void {
    this.commands.push(command);
    if (command === "uci") this.emit("uciok");
    if (command === "isready") this.emit("readyok");
    if (command.startsWith("go depth")) {
      this.emit("info depth 8 nodes 1200 nps 9000 time 130 pv e2e4 e7e5");
      this.emit("bestmove e2e4 ponder e7e5");
    }
    if (command === "stop") this.emit("bestmove (none)");
  }

  emit(data: string): void {
    queueMicrotask(() => this.onmessage?.({ data } as MessageEvent));
  }

  terminate(): void {
    this.terminated = true;
  }
}

describe("StockfishEngine reliability", () => {
  it("completes UCI handshake and returns a best move with telemetry", async () => {
    const worker = new FakeWorker();
    const engine = new StockfishEngine("engine.js", () => worker as unknown as Worker);
    const onInfo = vi.fn();
    await expect(engine.analyze("startpos", 8, 2, onInfo)).resolves.toBe("e2e4");
    expect(worker.commands).toEqual([
      "uci", "isready", "setoption name MultiPV value 2", "isready",
      "position fen startpos", "go depth 8"
    ]);
    expect(onInfo).toHaveBeenCalledWith(expect.objectContaining({ depth: 8, nodes: 1200, nps: 9000 }));
    engine.dispose();
    expect(worker.terminated).toBe(true);
  });

  it("reuses one worker across sequential analyses", async () => {
    const worker = new FakeWorker();
    const engine = new StockfishEngine("engine.js", () => worker as unknown as Worker);
    await engine.analyze("fen-one", 10, 1, () => undefined);
    await engine.analyze("fen-two", 12, 1, () => undefined);
    expect(worker.commands.filter((command) => command === "uci")).toHaveLength(1);
    expect(worker.commands).toContain("position fen fen-two");
    engine.dispose();
  });

  it("terminates the worker on disposal", async () => {
    const worker = new FakeWorker();
    const engine = new StockfishEngine("engine.js", () => worker as unknown as Worker);
    await engine.init();
    engine.dispose();
    expect(worker.terminated).toBe(true);
  });
});
