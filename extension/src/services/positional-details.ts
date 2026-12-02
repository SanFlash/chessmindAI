import { Chess, type Color, type Square } from "chess.js";

export interface PositionalSideDetail {
  color: Color;
  bishopPair: boolean;
  bishops: Square[];
  badBishopCandidates: Square[];
  sameColorPawnCounts: Record<string, number>;
  spaceSquares: number;
  advancedCentralPawns: Square[];
  defendedPieces: Square[];
  coordinationPairs: number;
  kingZoneAttackers: number;
  exposedKingFiles: string[];
  notes: string[];
}
export interface PositionalDetailReport {
  white: PositionalSideDetail;
  black: PositionalSideDetail;
  caveat: string;
}

const FILES = "abcdefgh";
const enemyOf = (color: Color): Color => color === "w" ? "b" : "w";
const fileOf = (square: Square) => FILES.indexOf(square[0]);
const rankOf = (square: Square) => Number(square[1]);
const squareAt = (file: number, rank: number): Square | null =>
  file >= 0 && file < 8 && rank >= 1 && rank <= 8 ? `${FILES[file]}${rank}` as Square : null;
const squareColor = (square: Square) => (fileOf(square) + rankOf(square)) % 2;

function bishopRayMobility(game: Chess, square: Square): number {
  let count = 0;
  for (const [df, dr] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    let file = fileOf(square) + df;
    let rank = rankOf(square) + dr;
    while (file >= 0 && file < 8 && rank >= 1 && rank <= 8) {
      count += 1;
      if (game.get(squareAt(file, rank)!)) break;
      file += df;
      rank += dr;
    }
  }
  return count;
}

function sideDetail(game: Chess, color: Color): PositionalSideDetail {
  const enemy = enemyOf(color);
  const board = game.board().flat().filter((piece): piece is NonNullable<typeof piece> => piece !== null);
  const own = board.filter(piece => piece.color === color);
  const enemyPieces = board.filter(piece => piece.color === enemy);
  const ownPawns = own.filter(piece => piece.type === "p");
  const bishops = own.filter(piece => piece.type === "b");
  const knights = own.filter(piece => piece.type === "n");
  const minors = [...bishops, ...knights];
  const bishopPair = bishops.length >= 2;
  const sameColorPawnCounts = {
    light: ownPawns.filter(piece => squareColor(piece.square) === 0).length,
    dark: ownPawns.filter(piece => squareColor(piece.square) === 1).length
  };
  const badBishopCandidates = bishops.filter(bishop => {
    const matchingColorPawns = ownPawns.filter(pawn =>
      squareColor(pawn.square) === squareColor(bishop.square)
    ).length;
    return matchingColorPawns >= 3 && bishopRayMobility(game, bishop.square) <= 7;
  }).map(piece => piece.square);
  const spaceSquares = new Set<Square>();
  const advancedCentralPawns: Square[] = [];
  for (const piece of own) {
    const rank = rankOf(piece.square);
    const central = ["c", "d", "e", "f"].includes(piece.square[0]);
    const enemyHalf = color === "w" ? rank >= 4 && rank <= 6 : rank >= 3 && rank <= 5;
    if (central && enemyHalf) {
      for (const square of game.attackers(piece.square, color)) spaceSquares.add(square as Square);
      if (piece.type === "p" && (color === "w" ? rank >= 4 : rank <= 5)) advancedCentralPawns.push(piece.square);
    }
  }
  // Count controlled central squares in the opponent half, not just attacks originating there.
  for (const file of ["c", "d", "e", "f"]) {
    for (const rank of (color === "w" ? [4, 5, 6] : [3, 4, 5])) {
      const square = `${file}${rank}` as Square;
      if (game.attackers(square, color).length) spaceSquares.add(square);
    }
  }
  const defendedPieces = own.filter(piece => piece.type !== "k" &&
    game.attackers(piece.square, color).length > 0
  ).map(piece => piece.square);
  const coordinationPairs = minors.filter(piece =>
    game.attackers(piece.square, color).length > 0
  ).length;
  const king = own.find(piece => piece.type === "k");
  const kingZone = king ? [-1, 0, 1].flatMap(df => [-1, 0, 1].map(dr =>
    squareAt(fileOf(king.square) + df, rankOf(king.square) + dr)
  ).filter((square): square is Square => square !== null)) : [];
  const kingZoneAttackers = kingZone.reduce((sum, square) =>
    sum + game.attackers(square, enemy).length, 0);
  const kingFile = king ? fileOf(king.square) : -1;
  const kingFiles = [kingFile - 1, kingFile, kingFile + 1].filter(file => file >= 0 && file < 8);
  const exposedKingFiles = kingFiles.filter(file => !ownPawns.some(pawn => fileOf(pawn.square) === file))
    .map(file => FILES[file]);
  const notes: string[] = [];
  if (bishopPair) notes.push("Bishop pair present; its value depends on pawn structure and available diagonals.");
  if (badBishopCandidates.length) notes.push(`Bad-bishop candidates: ${badBishopCandidates.join(", ")} (same-colour pawn congestion and restricted rays).`);
  if (spaceSquares.size >= 8) notes.push("Meaningful central-space control detected by the current attack map.");
  if (defendedPieces.length) notes.push(`${defendedPieces.length} friendly piece(s) currently defended by another friendly piece.`);
  if (kingZoneAttackers >= 5) notes.push("Elevated enemy attack-map activity around the king; verify concrete threats.");
  if (exposedKingFiles.length) notes.push(`King-side adjacent files without friendly pawns: ${exposedKingFiles.join(", ")}.`);
  if (!notes.length) notes.push("No high-signal positional detail was flagged by this heuristic pass.");
  return {
    color, bishopPair, bishops: bishops.map(piece => piece.square), badBishopCandidates,
    sameColorPawnCounts, spaceSquares: spaceSquares.size, advancedCentralPawns,
    defendedPieces, coordinationPairs, kingZoneAttackers, exposedKingFiles, notes
  };
}

/** Phase 22 descriptive positional features. This is not a chess engine evaluation. */
export function analyzePositionalDetails(fen: string): PositionalDetailReport {
  const game = new Chess(fen);
  return {
    white: sideDetail(game, "w"),
    black: sideDetail(game, "b"),
    caveat: "Bishop quality, space, coordination and king exposure are simplified geometric heuristics. They do not account fully for pins, exchanges, tactical threats, move order or long-term plans. Use Stockfish for concrete evaluation."
  };
}
