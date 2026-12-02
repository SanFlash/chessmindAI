import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";

export interface PawnStructure {
  doubled: Square[];
  isolated: Square[];
  passed: Square[];
  islands: number;
}
export interface StrategicSideReport {
  color: Color;
  pawns: PawnStructure;
  weakSquares: Square[];
  outposts: Square[];
  openFiles: string[];
  semiOpenFiles: string[];
  rooksOnOpenFiles: Square[];
  rooksOnSemiOpenFiles: Square[];
  pawnShield: number;
  kingZonePressure: number;
  controlledSquares: number;
}
export interface StrategicReport {
  white: StrategicSideReport;
  black: StrategicSideReport;
  balance: "white-indicators" | "black-indicators" | "balanced-indicators";
  summary: string[];
  caveat: string;
}

const FILES = "abcdefgh";
const pieceTypes: PieceSymbol[] = ["p", "n", "b", "r", "q", "k"];
const colorName = (color: Color) => color === "w" ? "White" : "Black";
const rankOf = (square: Square) => Number(square[1]);
const fileOf = (square: Square) => FILES.indexOf(square[0]);
const forward = (color: Color) => color === "w" ? 1 : -1;
const enemyOf = (color: Color): Color => color === "w" ? "b" : "w";

function squareAt(file: number, rank: number): Square | null {
  return file >= 0 && file < 8 && rank >= 1 && rank <= 8 ? `${FILES[file]}${rank}` as Square : null;
}

function controlledSquares(game: Chess, color: Color): Set<Square> {
  const result = new Set<Square>();
  for (const file of FILES) {
    for (let rank = 1; rank <= 8; rank += 1) {
      const square = `${file}${rank}` as Square;
      if (game.attackers(square, color).length) result.add(square);
    }
  }
  return result;
}

function pawnStructure(pawns: Square[], enemyPawns: Square[], color: Color): PawnStructure {
  const byFile = Array.from({ length: 8 }, (_, file) => pawns.filter(square => fileOf(square) === file));
  const doubled = byFile.flatMap(column => column.length > 1 ? column.slice(1) : []);
  const isolated = pawns.filter(square => {
    const file = fileOf(square);
    return !byFile[file - 1]?.length && !byFile[file + 1]?.length;
  });
  const passed = pawns.filter(square => !enemyPawns.some(enemy =>
    Math.abs(fileOf(enemy) - fileOf(square)) <= 1 &&
    (rankOf(enemy) - rankOf(square)) * forward(color) > 0
  ));
  const occupiedFiles = byFile.map((column, index) => column.length ? index : -1).filter(index => index >= 0);
  const islands = occupiedFiles.reduce((count, file, index) =>
    count + (index === 0 || file !== occupiedFiles[index - 1] + 1 ? 1 : 0), 0);
  return { doubled, isolated, passed, islands };
}

function sideReport(game: Chess, color: Color, ownPawns: Square[], enemyPawns: Square[]): StrategicSideReport {
  const enemy = enemyOf(color);
  const board = game.board().flat().filter((piece): piece is NonNullable<typeof piece> => piece !== null);
  const ownPieces = board.filter(piece => piece.color === color);
  const enemyPieces = board.filter(piece => piece.color === enemy);
  const structure = pawnStructure(ownPawns, enemyPawns, color);
  const ownPawnControl = new Set<Square>();
  for (const pawn of ownPawns) {
    for (const df of [-1, 1]) {
      const target = squareAt(fileOf(pawn) + df, rankOf(pawn) + forward(color));
      if (target) ownPawnControl.add(target);
    }
  }
  const weakSquares: Square[] = [];
  for (let file = 0; file < 8; file += 1) {
    for (let rank = 1; rank <= 8; rank += 1) {
      const square = squareAt(file, rank)!;
      const inEnemyHalf = color === "w" ? rank >= 5 : rank <= 4;
      if (inEnemyHalf && !ownPawnControl.has(square) && !ownPawns.some(pawn =>
        fileOf(pawn) === file && (rankOf(square) - rankOf(pawn)) * forward(color) > 0
      )) weakSquares.push(square);
    }
  }
  const outposts = ownPieces.filter(piece => piece.type === "n" || piece.type === "b").filter(piece => {
    const advanced = color === "w" ? rankOf(piece.square) >= 5 : rankOf(piece.square) <= 4;
    const supported = ownPawnControl.has(piece.square);
    const challengeable = enemyPawns.some(pawn =>
      Math.abs(fileOf(pawn) - fileOf(piece.square)) === 1 &&
      (rankOf(piece.square) - rankOf(pawn)) * forward(color) > 0
    );
    return advanced && supported && !challengeable;
  }).map(piece => piece.square);
  const ownByFile = Array.from({ length: 8 }, (_, file) => ownPawns.some(pawn => fileOf(pawn) === file));
  const enemyByFile = Array.from({ length: 8 }, (_, file) => enemyPawns.some(pawn => fileOf(pawn) === file));
  const openFiles = FILES.split("").filter((_, file) => !ownByFile[file] && !enemyByFile[file]);
  const semiOpenFiles = FILES.split("").filter((_, file) => !ownByFile[file] && enemyByFile[file]);
  const rooks = ownPieces.filter(piece => piece.type === "r");
  const king = ownPieces.find(piece => piece.type === "k");
  const kingFile = king ? fileOf(king.square) : -1;
  const kingRank = king ? rankOf(king.square) : -1;
  const shieldRanks = [kingRank + forward(color), kingRank + 2 * forward(color)];
  const pawnShield = ownPawns.filter(pawn =>
    Math.abs(fileOf(pawn) - kingFile) <= 1 && shieldRanks.includes(rankOf(pawn))
  ).length;
  const kingZone = king ? [-1, 0, 1].flatMap(df => [-1, 0, 1].map(dr =>
    squareAt(kingFile + df, kingRank + dr)
  ).filter((square): square is Square => square !== null)) : [];
  const kingZonePressure = kingZone.reduce((count, square) =>
    count + game.attackers(square, enemy).length, 0);
  const control = controlledSquares(game, color);
  return {
    color, pawns: structure, weakSquares, outposts, openFiles, semiOpenFiles,
    rooksOnOpenFiles: rooks.filter(rook => openFiles.includes(rook.square[0])).map(rook => rook.square),
    rooksOnSemiOpenFiles: rooks.filter(rook => semiOpenFiles.includes(rook.square[0])).map(rook => rook.square),
    pawnShield, kingZonePressure, controlledSquares: control.size
  };
}

/** Descriptive positional indicators only; intentionally separate from Stockfish evaluation. */
export function analyzeStrategicPosition(fen: string): StrategicReport {
  const game = new Chess(fen);
  const board = game.board().flat().filter((piece): piece is NonNullable<typeof piece> => piece !== null);
  const whitePawns = board.filter(piece => piece.color === "w" && piece.type === "p").map(piece => piece.square);
  const blackPawns = board.filter(piece => piece.color === "b" && piece.type === "p").map(piece => piece.square);
  const white = sideReport(game, "w", whitePawns, blackPawns);
  const black = sideReport(game, "b", blackPawns, whitePawns);
  const indicators = (side: StrategicSideReport) =>
    side.pawns.passed.length * 2 + side.outposts.length * 2 +
    side.rooksOnOpenFiles.length + side.rooksOnSemiOpenFiles.length +
    side.pawns.doubled.length * -1 + side.pawns.isolated.length * -1;
  const whiteIndicators = indicators(white);
  const blackIndicators = indicators(black);
  const balance = whiteIndicators > blackIndicators ? "white-indicators" :
    blackIndicators > whiteIndicators ? "black-indicators" : "balanced-indicators";
  const summary: string[] = [];
  for (const [label, side] of [["White", white], ["Black", black]] as const) {
    if (side.pawns.doubled.length) summary.push(`${label}: doubled pawns on ${side.pawns.doubled.join(", ")}.`);
    if (side.pawns.isolated.length) summary.push(`${label}: ${side.pawns.isolated.length} isolated pawn(s).`);
    if (side.pawns.passed.length) summary.push(`${label}: passed-pawn candidates on ${side.pawns.passed.join(", ")}.`);
    if (side.outposts.length) summary.push(`${label}: supported minor-piece outpost candidates on ${side.outposts.join(", ")}.`);
    if (side.rooksOnOpenFiles.length) summary.push(`${label}: rook(s) on open files at ${side.rooksOnOpenFiles.join(", ")}.`);
    if (side.rooksOnSemiOpenFiles.length) summary.push(`${label}: rook(s) on semi-open files at ${side.rooksOnSemiOpenFiles.join(", ")}.`);
  }
  if (!summary.length) summary.push("No high-signal structural feature was detected by this heuristic pass.");
  return {
    white, black, balance, summary,
    caveat: "Weak squares, pawn outposts, king-zone pressure and the indicator balance are heuristic descriptors. Attack maps include defended/occupied squares and do not prove tactical safety. This is not a positional engine score, win probability, or substitute for Stockfish calculation."
  };
}
