import { useCallback, useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Activity, ArrowDownUp, Download, RotateCcw, Upload, ShieldCheck, BrainCircuit } from "lucide-react";
import { ChessBoard } from "./components/ChessBoard";
import { loadAnalysis, saveAnalysis } from "./services/storage";
import "./styles.css";

type Mode = "study" | "post-game";

export default function App({ compact = false }: { compact?: boolean }) {
  const [game, setGame] = useState(() => new Chess());
  const [fenInput, setFenInput] = useState("");
  const [pgnInput, setPgnInput] = useState("");
  const [notice, setNotice] = useState("Ready for analysis");
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState<Mode>("study");
  const [showImport, setShowImport] = useState(false);
  const [revision, setRevision] = useState(0);

  const refresh = useCallback((next: Chess) => {
    setGame(next);
    setRevision((value) => value + 1);
    setNotice(next.isCheckmate() ? "Checkmate" : next.isDraw() ? "Draw position" : next.isCheck() ? "Check" : "Position updated");
  }, []);

  useEffect(() => {
    let active = true;
    loadAnalysis().then((saved) => {
      if (!active || !saved) return;
      try {
        const restored = new Chess(saved.fen);
        if (saved.pgn) restored.loadPgn(saved.pgn);
        setGame(restored);
        setNotice("Restored your previous local study");
      } catch {
        setNotice("Saved position could not be restored; starting a new study");
      }
    }).catch(() => setNotice("Local storage unavailable"));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveAnalysis({ fen: game.fen(), pgn: game.pgn(), updatedAt: new Date().toISOString() })
        .catch(() => setNotice("Could not save this position locally"));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [game, revision]);

  const history = useMemo(() => game.history(), [game, revision]);
  const movePairs = useMemo(() => {
    const pairs: string[][] = [];
    for (let i = 0; i < history.length; i += 2) pairs.push([history[i], history[i + 1] ?? ""]);
    return pairs;
  }, [history]);

  const makeMove = (from: Square, to: Square) => {
    const next = new Chess(game.fen());
    try {
      const piece = next.get(from);
      const promotion = piece?.type === "p" && (to.endsWith("8") || to.endsWith("1")) ? "q" : undefined;
      next.move({ from, to, promotion });
      refresh(next);
    } catch {
      setNotice("Illegal move — position unchanged");
    }
  };

  const reset = () => { refresh(new Chess()); setNotice("New study started"); };
  const undo = () => {
    const next = new Chess(game.fen());
    next.undo();
    const moves = game.history({ verbose: true });
    if (moves.length) {
      const replay = new Chess();
      moves.slice(0, -1).forEach((move) => replay.move({ from: move.from, to: move.to, promotion: move.promotion }));
      refresh(replay);
    } else refresh(next);
  };

  const importFen = () => {
    try {
      const next = new Chess(fenInput.trim());
      refresh(next);
      setShowImport(false);
      setNotice("FEN imported successfully");
    } catch {
      setNotice("Invalid FEN. Check the notation and try again.");
    }
  };

  const importPgn = () => {
    try {
      const next = new Chess();
      next.loadPgn(pgnInput);
      refresh(next);
      setShowImport(false);
      setNotice("PGN imported successfully");
    } catch {
      setNotice("Invalid PGN. Check the game notation and try again.");
    }
  };

  const exportPgn = () => {
    const blob = new Blob([game.pgn()], { type: "application/x-chess-pgn" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "chessmind-analysis.pgn";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openSidePanel = () => {
    if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
      chrome.windows.getCurrent((windowInfo) => {
        if (windowInfo.id !== undefined) chrome.runtime.sendMessage({ type: "CHESSMIND_OPEN_SIDE_PANEL", windowId: windowInfo.id });
      });
    } else setNotice("Load the unpacked extension in Chrome to open the browser side panel");
  };

  return (
    <main className={compact ? "app compact" : "app"}>
      <header className="topbar">
        <div className="brand-mark">♞</div>
        <div className="brand-copy"><strong>CHESSMIND <span>AI</span></strong><small>CHESS INTELLIGENCE WORKSTATION</small></div>
        <div className="top-actions">
          {compact && <button className="icon-button" title="Open full analysis panel" onClick={openSidePanel}><Activity size={17}/></button>}
          <span className="local-pill"><span/> LOCAL</span>
        </div>
      </header>

      <section className="mode-strip">
        <ShieldCheck size={15}/>
        <span><b>{mode === "study" ? "STUDY MODE" : "POST-GAME REVIEW"}</b> · Standalone analysis</span>
        <select value={mode} onChange={(event) => setMode(event.target.value as Mode)} aria-label="Analysis mode">
          <option value="study">Study</option><option value="post-game">Post-game</option>
        </select>
      </section>

      <div className="workspace">
        <section className="board-column">
          <div className="section-heading"><div><span className="eyebrow">LIVE POSITION</span><h1>Analysis board</h1></div><span className="turn-indicator">{game.turn() === "w" ? "WHITE" : "BLACK"} TO MOVE</span></div>
          <div className="board-frame"><ChessBoard game={game} onMove={makeMove} flipped={flipped} lastMove={game.history({ verbose: true }).slice(-1)[0] ?? null}/></div>
          <div className="board-controls">
            <button className="control-button" onClick={undo}><RotateCcw size={15}/> Undo</button>
            <button className="control-button" onClick={() => setFlipped((value) => !value)}><ArrowDownUp size={15}/> Flip</button>
            <button className="control-button" onClick={reset}><RotateCcw size={15}/> New game</button>
            <button className="control-button primary" onClick={exportPgn}><Download size={15}/> Export PGN</button>
          </div>
          <div className="move-history">
            <div className="panel-title">MOVE HISTORY <span>{history.length} PLIES</span></div>
            {movePairs.length ? <div className="moves">{movePairs.map((pair, index) => <div className="move-row" key={index}><span>{index + 1}.</span><b>{pair[0]}</b><b>{pair[1]}</b></div>)}</div> : <p className="muted">Make a move or import a PGN to begin.</p>}
          </div>
        </section>

        <aside className="insight-column">
          <section className="panel position-panel">
            <div className="panel-title"><span>POSITION OVERVIEW</span><span className="live-dot">● READY</span></div>
            <div className="eval-placeholder"><div className="eval-score">—</div><div><b>Engine not connected</b><p>Real Stockfish analysis will appear here once the engine worker is integrated.</p></div></div>
            <div className="stat-grid"><div><small>MOVE</small><b>{Math.floor(history.length / 2) + 1}</b></div><div><small>TURN</small><b>{game.turn() === "w" ? "White" : "Black"}</b></div><div><small>STATUS</small><b>{game.isCheckmate() ? "Mate" : game.isDraw() ? "Draw" : game.isCheck() ? "Check" : "Active"}</b></div></div>
          </section>

          <section className="panel">
            <div className="panel-title"><span><BrainCircuit size={15}/> OPPONENT INTELLIGENCE</span><span className="tag muted-tag">DATA NEEDED</span></div>
            <h3>Behavioral profile</h3>
            <p className="muted">No opponent games have been supplied. Behavioral metrics and personalized predictions are intentionally unavailable until there is enough evidence.</p>
            <div className="confidence-note">Predictions will show sample size, confidence and calibration. Engine-best moves will never be mislabeled as human probabilities.</div>
          </section>

          <section className="panel">
            <div className="panel-title"><span>TACTICAL & STRATEGIC INSIGHTS</span><span className="tag muted-tag">PENDING ENGINE</span></div>
            <div className="empty-state"><Activity size={22}/><b>Analysis engine pending</b><span>Connect Stockfish to calculate candidate moves, threats and legal variations.</span></div>
          </section>

          <section className="panel import-panel">
            <div className="panel-title"><span>POSITION TOOLS</span><button className="text-button" onClick={() => setShowImport((value) => !value)}><Upload size={14}/> Import</button></div>
            {showImport && <div className="import-fields"><label>FEN position<input value={fenInput} onChange={(event) => setFenInput(event.target.value)} placeholder="Paste FEN notation"/></label><button className="small-action" onClick={importFen}>Load FEN</button><label>PGN game<textarea value={pgnInput} onChange={(event) => setPgnInput(event.target.value)} placeholder="Paste PGN moves..."/></label><button className="small-action" onClick={importPgn}>Load PGN</button></div>}
            <div className="fen-box"><small>CURRENT FEN</small><code>{game.fen()}</code></div>
          </section>
        </aside>
      </div>
      <footer className="statusbar"><span><i/> {notice}</span><span>CHESSMIND AI · FOUNDATION BUILD 0.1.0</span></footer>
    </main>
  );
}