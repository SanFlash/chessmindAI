import { Chess, type Color, type Square } from "chess.js";

export interface StrategicCandidate {
  square: Square;
  san: string;
  reason: string;
}
export interface StrategicPlanningSide {
  color: Color;
  pawnBreaks: StrategicCandidate[];
  weakPawns: Square[];
  rookInvasions: StrategicCandidate[];
  improvePieces: { square: Square; piece: string; legalMoves: number }[];
  kingSideActivity: number;
  queenSideActivity: number;
  plans: string[];
  studyPrompt: string;
  studyPromptHi: string;
}
export interface StrategicPlanningReport {
  white: StrategicPlanningSide;
  black: StrategicPlanningSide;
  summary: string[];
  caveat: string;
}

const enemyOf = (color: Color): Color => color === "w" ? "b" : "w";
const ownLabel = (color: Color) => color === "w" ? "White" : "Black";

/** Counts attack-map pressure in the three files around the opposing king. */
function wingActivity(game: Chess, color: Color, wing: "king" | "queen"): number {
  const enemyKing = game.board().flat().find(piece => piece?.type === "k" && piece.color === enemyOf(color));
  if (!enemyKing) return 0;
  const kingFile = enemyKing.square.charCodeAt(0) - 97;
  const files = wing === "king" ? [5, 6, 7] : [0, 1, 2];
  let count = 0;
  for (let file = 0; file < 8; file += 1) {
    if (!files.includes(file) || Math.abs(file - kingFile) > 3) continue;
    for (let rank = Math.max(1, Number(enemyKing.square[1]) - 2); rank <= Math.min(8, Number(enemyKing.square[1]) + 2); rank += 1) {
      const square = `${String.fromCharCode(97 + file)}${rank}` as Square;
      count += game.attackers(square, color).length;
    }
  }
  return count;
}

function sidePlan(game: Chess, color: Color): StrategicPlanningSide {
  const enemy = enemyOf(color);
  const board = game.board().flat().filter((piece): piece is NonNullable<typeof piece> => piece !== null);
  const pawns = board.filter(piece => piece.color === color && piece.type === "p");
  const enemyPawns = board.filter(piece => piece.color === enemy && piece.type === "p");
  const position = game.turn() === color ? game : new Chess(game.fen().split(" ").map((field, index) => index === 1 ? color : field).join(" "));
  const legal = position.moves({ verbose: true });
  const ownMoves = legal.filter(move => position.get(move.from)?.color === color);
  const pawnBreaks = ownMoves.filter(move => move.piece === "p" && (
    Boolean(move.captured) ||
    enemyPawns.some(pawn => Math.abs(pawn.square.charCodeAt(0) - move.to.charCodeAt(0)) <= 1 &&
      Math.abs(Number(pawn.square[1]) - Number(move.to[1])) <= 1)
  )).slice(0, 6).map(move => ({
    square: move.to,
    san: move.san,
    reason: move.captured ? "Legal pawn capture challenges the opposing structure." : "Legal pawn advance approaches an opposing pawn chain."
  }));

  const weakPawns = pawns.filter(pawn => {
    const enemyPawnAttack = game.attackers(pawn.square, enemy).some(square => game.get(square)?.type === "p");
    const friendlyPawnSupport = game.attackers(pawn.square, color).some(square => game.get(square)?.type === "p");
    return enemyPawnAttack && !friendlyPawnSupport;
  }).map(pawn => pawn.square);

  const rookInvasions = ownMoves.filter(move => move.piece === "r" &&
    Number(move.to[1]) === (color === "w" ? 7 : 2) &&
    (move.to[0] === "a" || move.to[0] === "b" || move.to[0] === "c" || move.to[0] === "d" ||
     move.to[0] === "e" || move.to[0] === "f" || move.to[0] === "g" || move.to[0] === "h")
  ).slice(0, 4).map(move => ({
    square: move.to,
    san: move.san,
    reason: "Legal rook move reaches the opponent's second rank; verify tactical safety."
  }));

  const improvePieces = board.filter(piece => piece.color === color && (piece.type === "n" || piece.type === "b"))
    .filter(piece => piece.square[1] === (color === "w" ? "1" : "8"))
    .map(piece => ({
      square: piece.square,
      piece: piece.type === "n" ? "Knight" : "Bishop",
      legalMoves: ownMoves.filter(move => move.from === piece.square).length
    }))
    .filter(piece => piece.legalMoves > 0)
    .slice(0, 4);

  const kingSideActivity = wingActivity(game, color, "king");
  const queenSideActivity = wingActivity(game, color, "queen");
  const plans: string[] = [];
  if (pawnBreaks.length) plans.push(`Consider the pawn-break candidates ${pawnBreaks.map(item => item.san).join(", ")}; calculate exchanges before committing.`);
  if (weakPawns.length) plans.push(`Pressure may be directed at unsupported pawn target(s) ${weakPawns.join(", ")}.`);
  if (rookInvasions.length) plans.push(`A rook route to the seventh/second rank is available: ${rookInvasions.map(item => item.san).join(", ")}.`);
  if (improvePieces.length) plans.push(`Review development of ${improvePieces.map(item => `${item.piece.toLowerCase()} ${item.square}`).join(", ")}.`);
  if (kingSideActivity > queenSideActivity + 3) plans.push("Attack-map activity is more concentrated on the king side; inspect king safety and forcing lines.");
  if (queenSideActivity > kingSideActivity + 3) plans.push("Attack-map activity is more concentrated on the queen side; inspect pawn expansion and open files.");
  if (!plans.length) plans.push("No clear strategic plan stands out from these local indicators; compare candidate plans with Stockfish.");
  const label = ownLabel(color);
  const studyPrompt = pawnBreaks.length
    ? `${label} to move: which pawn break changes the pawn contact most, and what exchange follows?`
    : weakPawns.length
      ? `${label} to move: how could you increase pressure on ${weakPawns[0]} without weakening your own king?`
      : rookInvasions.length
        ? `${label} to move: what must be checked before playing ${rookInvasions[0].san}?`
        : `${label} to move: identify your least active minor piece and a safe route to improve it.`;
  const studyPromptHi = pawnBreaks.length
    ? `${label === "White" ? "सफेद" : "काले"} की चाल: कौन-सा pawn break प्यादों के संपर्क को बदलेगा, और उसके बाद कौन-सा exchange होगा?`
    : weakPawns.length
      ? `${label === "White" ? "सफेद" : "काले"} की चाल: अपने राजा को कमजोर किए बिना ${weakPawns[0]} पर दबाव कैसे बढ़ाएँगे?`
      : rookInvasions.length
        ? `${label === "White" ? "सफेद" : "काले"} की चाल: ${rookInvasions[0].san} खेलने से पहले किन tactical बातों की जाँच करेंगे?`
        : `${label === "White" ? "सफेद" : "काले"} की चाल: अपना सबसे कम सक्रिय minor piece पहचानें और उसे सुधारने का सुरक्षित रास्ता बताएं।`;
  return { color, pawnBreaks, weakPawns, rookInvasions, improvePieces, kingSideActivity, queenSideActivity, plans, studyPrompt, studyPromptHi };
}

/** Local strategic study heuristics. No engine score, probability, or best-move claim. */
export function analyzeStrategicPlanning(fen: string): StrategicPlanningReport {
  const game = new Chess(fen);
  const white = sidePlan(game, "w");
  const black = sidePlan(game, "b");
  const summary = [
    ...white.plans.slice(0, 2).map(item => `White: ${item}`),
    ...black.plans.slice(0, 2).map(item => `Black: ${item}`)
  ];
  return {
    white, black,
    summary: summary.length ? summary : ["No high-signal strategic plan detected."],
    caveat: "Pawn breaks and rook routes are legal-move candidates, not recommendations. Weak-pawn and wing-activity labels use simplified attack maps; pins, exchanges, tempo, king safety and engine tactics may change the assessment. Use Stockfish to verify concrete lines."
  };
}
