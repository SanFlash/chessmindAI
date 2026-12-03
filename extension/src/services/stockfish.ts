import { parseUciBestMove, parseUciInfo, type UciInfo } from "./uci";

type EngineListener = (info: UciInfo) => void;

export class StockfishEngine {
  private worker: Worker | null = null;
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private waiters = new Map<string, { resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  private activeResolve: ((bestMove: string) => void) | null = null;
  private activeReject: ((error: Error) => void) | null = null;
  private activeTimer: ReturnType<typeof globalThis.setTimeout> | null = null;
  private onInfo: EngineListener | null = null;
  private onError: ((message: string) => void) | null = null;

  constructor(\n    private readonly workerUrl: string,\n    private readonly createWorker: (url: string) => Worker = (url) => new Worker(url)\n  ) {}

  private send(command: string): void {
    if (!this.worker) throw new Error("Stockfish worker is not initialized");
    this.worker.postMessage(command);
  }

  private waitFor(token: string, timeoutMs = 15000): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = globalThis.setTimeout(() => {
        this.waiters.delete(token);
        reject(new Error("Stockfish timed out waiting for " + token));
      }, timeoutMs);
      this.waiters.set(token, { resolve, reject, timer });
    });
  }

  private handleMessage(raw: unknown): void {
    const line = String(raw ?? "").trim();
    if (!line) return;
    const waiter = this.waiters.get(line);
    if (waiter) {
      globalThis.clearTimeout(waiter.timer);
      this.waiters.delete(line);
      waiter.resolve();
    }
    if (line.startsWith("info ")) {
      const info = parseUciInfo(line);
      if (info) this.onInfo?.(info);
    }
    if (line.startsWith("bestmove ")) {
      const best = parseUciBestMove(line);
      if (this.activeTimer !== null) globalThis.clearTimeout(this.activeTimer);
      this.activeTimer = null;
      const resolve = this.activeResolve;
      this.activeResolve = null;
      this.activeReject = null;
      resolve?.(best?.move ?? "(none)");
    }
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      this.worker = this.createWorker(this.workerUrl);
      this.worker.onmessage = (event: MessageEvent) => this.handleMessage(event.data);
      this.worker.onerror = (event) => {
        const message = event.message || "Stockfish worker failed";
        this.onError?.(message);
        this.activeReject?.(new Error(message));
        this.dispose();
      };
      const uciReady = this.waitFor("uciok");
      this.send("uci");
      await uciReady;
      const engineReady = this.waitFor("readyok");
      this.send("isready");
      await engineReady;
      this.initialized = true;
    })();
    try {
      await this.initPromise;
    } catch (error) {
      this.dispose();
      throw error;
    } finally {
      this.initPromise = null;
    }
  }

  private async stopCurrent(): Promise<void> {
    if (!this.activeResolve) return;
    const finished = new Promise<void>((resolve) => {
      const previousResolve = this.activeResolve;
      this.activeResolve = (move) => {
        previousResolve?.(move);
        resolve();
      };
    });
    this.send("stop");
    await Promise.race([finished, new Promise<void>((resolve) => globalThis.setTimeout(resolve, 2500))]);
  }

  async analyze(
    fen: string,
    depth: number,
    multiPv: number,
    onInfo: EngineListener,
    onError?: (message: string) => void
  ): Promise<string> {
    await this.init();
    await this.stopCurrent();
    this.onInfo = onInfo;
    this.onError = onError ?? null;
    this.send("setoption name MultiPV value " + Math.max(1, Math.min(5, multiPv)));
    const ready = this.waitFor("readyok");
    this.send("isready");
    await ready;
    return new Promise((resolve, reject) => {
      this.activeResolve = resolve;
      this.activeReject = reject;
      this.activeTimer = globalThis.setTimeout(() => {
        this.activeResolve = null;
        this.activeReject = null;
        reject(new Error("Stockfish analysis exceeded the 90-second safety timeout"));
        this.send("stop");
      }, 90000);
      this.send("position fen " + fen);
      this.send("go depth " + Math.max(1, Math.min(30, depth)));
    });
  }

  async stop(): Promise<void> {
    await this.stopCurrent();
  }

  dispose(): void {
    if (this.activeTimer !== null) globalThis.clearTimeout(this.activeTimer);
    this.activeTimer = null;
    this.activeReject?.(new Error("Stockfish engine disposed"));
    this.activeResolve = null;
    this.activeReject = null;
    for (const waiter of this.waiters.values()) {
      globalThis.clearTimeout(waiter.timer);
      waiter.reject(new Error("Stockfish engine disposed"));
    }
    this.waiters.clear();
    this.worker?.terminate();
    this.worker = null;
    this.initialized = false;
    this.initPromise = null;
  }
}
