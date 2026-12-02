import { useMemo, useState, type DragEvent } from "react";
import type { Chess, Square } from "chess.js";

const glyphs: Record<string, string> = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟"
};

interface Props {
  game: Chess;
  onMove: (from: Square, to: Square) => void;
  flipped: boolean;
  lastMove?: { from: Square; to: Square } | null;
}

export function ChessBoard({ game, onMove, flipped, lastMove }: Props) {
  const [selected, setSelected] = useState<Square | null>(null);
  const files = flipped ? "hgfedcba".split("") : "abcdefgh".split("");
  const ranks = flipped ? [1,2,3,4,5,6,7,8] : [8,7,6,5,4,3,2,1];
  const legalTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(game.moves({ square: selected, verbose: true }).map((move) => move.to));
  }, [game, selected]);

  const choose = (square: Square) => {
    if (selected && legalTargets.has(square)) {
      onMove(selected, square);
      setSelected(null);
      return;
    }
    const piece = game.get(square);
    if (piece && piece.color === game.turn()) setSelected(square);
    else setSelected(null);
  };

  const handleDrop = (event: DragEvent, square: Square) => {
    event.preventDefault();
    const from = event.dataTransfer.getData("text/plain") as Square;
    if (from && game.get(from)?.color === game.turn()) onMove(from, square);
    setSelected(null);
  };

  return (
    <div className="board" role="grid" aria-label="Interactive chessboard">
      {ranks.flatMap((rank) => files.map((file) => {
        const square = `${file}${rank}` as Square;
        const piece = game.get(square);
        const dark = ((file.charCodeAt(0) - 97) + rank) % 2 === 0;
        const highlighted = square === selected || legalTargets.has(square) ||
          square === lastMove?.from || square === lastMove?.to;
        return (
          <button
            type="button"
            role="gridcell"
            aria-label={`${square}${piece ? ` ${piece.color === "w" ? "white" : "black"} ${piece.type}` : ""}`}
            key={square}
            className={`square ${dark ? "dark" : "light"} ${highlighted ? "highlight" : ""} ${legalTargets.has(square) ? "target" : ""}`}
            onClick={() => choose(square)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => handleDrop(event, square)}
          >
            {piece && (
              <span
                className={`piece ${piece.color === "w" ? "white-piece" : "black-piece"}`}
                draggable
                onDragStart={(event) => event.dataTransfer.setData("text/plain", square)}
              >
                {glyphs[piece.color + piece.type]}
              </span>
            )}
            {file === files[0] && <small className="coordinate rank">{rank}</small>}
            {rank === ranks[ranks.length - 1] && <small className="coordinate file">{file}</small>}
          </button>
        );
      }))}
    </div>
  );
}