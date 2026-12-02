import { Chess } from "chess.js";

export type EndgamePhase = "bare-kings" | "king-and-pawn" | "rook" | "minor-piece" | "queen" | "mixed" | "not-endgame";
export interface PassedPawn {
  square: string;
  color: "w" | "b";
  promotionMoves: number;
  opposingKingDistance: number | null;
  pathClear: boolean;
}
export interface EndgameReport {
  phase: EndgamePhase;
  material: { white: string[]; black: string[] };
  pieceCount: number;
  sideToMove: "w" | "b";
  kings: { white: string | null; black: string | null };
  opposition: { status: "direct" | "diagonal" | "none"; sideToMoveHasOpposition: boolean; explanation: string };
  passedPawns: PassedPawn[];
  notes: string[];
  tablebase: { status: "not-connected"; message: string };
}

const FILES = "abcdefgh";
const value = (type: string) => ({ q: 9, r: 5, b: 3, n: 3, p: 1 }[type] ?? 0);
const sq = (file: number, rank: number) => `${FILES[file]}${rank}`;
const coords = (square: string) => ({ file: FILES.indexOf(square[0]), rank: Number(square[1]) });
const distance = (a: string, b: string) => {
  const x = coords(a), y = coords(b);
  return Math.max(Math.abs(x.file-y.file), Math.abs(x.rank-y.rank));
};

export function analyzeEndgame(fen: string): EndgameReport {
  const chess = new Chess(fen);
  const board = chess.board();
  const pieces = board.flat().filter((piece): piece is NonNullable<typeof piece> => piece !== null);
  const byColor = {
    w: pieces.filter(piece => piece.color === "w"),
    b: pieces.filter(piece => piece.color === "b")
  };
  const squares = new Map(pieces.map(piece => [piece.square, piece]));
  const kingWhite = byColor.w.find(piece => piece.type === "k")?.square ?? null;
  const kingBlack = byColor.b.find(piece => piece.type === "k")?.square ?? null;
  const nonKings = pieces.filter(piece => piece.type !== "k");
  const queens = nonKings.filter(piece => piece.type === "q").length;
  const rooks = nonKings.filter(piece => piece.type === "r").length;
  const minors = nonKings.filter(piece => piece.type === "b" || piece.type === "n").length;
  const pawns = nonKings.filter(piece => piece.type === "p").length;
  let phase: EndgamePhase = "not-endgame";
  if (nonKings.length === 0) phase = "bare-kings";
  else if (queens === 0 && rooks === 0 && minors === 0 && pawns > 0) phase = "king-and-pawn";
  else if (queens === 0 && rooks > 0 && minors === 0) phase = "rook";
  else if (queens === 0 && rooks === 0 && minors > 0) phase = "minor-piece";
  else if (queens > 0 && rooks === 0 && minors === 0) phase = "queen";
  else if (nonKings.length <= 6 && queens === 0) phase = "mixed";
  else if (nonKings.length <= 8 && queens === 0) phase = "mixed";

  const opposition = (() => {
    if (!kingWhite || !kingBlack) return { status: "none" as const, sideToMoveHasOpposition: false, explanation: "Both kings are required to assess opposition." };
    const a = coords(kingWhite), b = coords(kingBlack);
    const df = Math.abs(a.file-b.file), dr = Math.abs(a.rank-b.rank);
    const alignedTwo = Math.max(df, dr) === 2 && (df === 0 || dr === 0 || df === dr);
    if (!alignedTwo) return { status: "none" as const, sideToMoveHasOpposition: false, explanation: "The kings are not in a simple direct or diagonal opposition geometry." };
    const status = df === 0 || dr === 0 ? "direct" as const : "diagonal" as const;
    const sideToMoveHasOpposition = chess.turn() === "w" ? false : true;
    return { status, sideToMoveHasOpposition, explanation: `${status === "direct" ? "Direct" : "Diagonal"} opposition geometry: the kings are two squares apart on an aligned file, rank or diagonal. The side-to-move flag is a geometric heuristic, not a complete zugzwang proof.` };
  })();

  const passedPawns: PassedPawn[] = pieces.filter(piece => piece.type === "p").flatMap(piece => {
    const { file, rank } = coords(piece.square);
    const enemies = byColor[piece.color === "w" ? "b" : "w"].filter(candidate => candidate.type === "p");
    const enemyCanChallenge = enemies.some(enemy => {
      const e = coords(enemy.square);
      const ahead = piece.color === "w" ? e.rank > rank : e.rank < rank;
      return ahead && Math.abs(e.file-file) <= 1;
    });
    if (enemyCanChallenge) return [];
    const step = piece.color === "w" ? 1 : -1;
    let pathClear = true;
    for (let r = rank + step; r !== (piece.color === "w" ? 9 : 0); r += step) {
      if (squares.has(sq(file, r))) { pathClear = false; break; }
    }
    const promotionMoves = piece.color === "w" ? 8-rank : rank-1;
    const enemyKing = piece.color === "w" ? kingBlack : kingWhite;
    const promotionSquare = sq(file, piece.color === "w" ? 8 : 1);
    return [{
      square: piece.square, color: piece.color,
      promotionMoves,
      opposingKingDistance: enemyKing ? distance(enemyKing, promotionSquare) : null,
      pathClear
    }];
  });

  const material = {
    white: byColor.w.filter(piece => piece.type !== "k").map(piece => piece.type.toUpperCase()).sort(),
    black: byColor.b.filter(piece => piece.type !== "k").map(piece => piece.type.toUpperCase()).sort()
  };
  const notes: string[] = [];
  if (phase === "king-and-pawn") notes.push("King activity and pawn races are often decisive; calculate legal king routes before advancing a pawn.");
  if (passedPawns.length) notes.push("Passed-pawn status is structural: no opposing pawn on the same or adjacent file can stop the pawn by capture.");
  if (passedPawns.some(pawn => !pawn.pathClear)) notes.push("At least one passed pawn has a piece directly blocking its promotion file.");
  if (phase === "rook") notes.push("Rook endings require concrete calculation of checking distance, king activity and pawn support; no named theoretical position is assumed.");
  if (phase === "bare-kings") notes.push("Bare kings cannot produce checkmate; this material configuration is drawn under standard chess rules.");
  if (phase === "not-endgame") notes.push("Material remains outside this module's simplified endgame buckets.");
  return {
    phase, material, pieceCount: pieces.length, sideToMove: chess.turn(),
    kings: { white: kingWhite, black: kingBlack }, opposition, passedPawns, notes,
    tablebase: { status: "not-connected", message: "No Syzygy tablebase provider is configured. This report does not claim tablebase WDL/DTZ results." }
  };
}
