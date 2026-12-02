import { Chess, type PieceSymbol, type Square } from "chess.js";
import type { UciScore } from "./uci";

export type ExplanationLanguage = "en" | "hi";
export type ExplanationFactKind = "capture" | "check" | "mate" | "castle" | "promotion" | "development" | "center" | "material";

export interface ExplanationFact {
  kind: ExplanationFactKind;
  text: string;
}

export interface PrincipalVariationExplanation {
  language: ExplanationLanguage;
  moveSan: string;
  pieceName: string;
  rank: number;
  depth: number | null;
  engineScore: string;
  summary: string;
  facts: ExplanationFact[];
  continuation: string[];
  caveat: string;
  source: "stockfish-pv-and-legal-board-facts";
}

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king"
};
const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const CENTER = new Set<Square>(["d4", "e4", "d5", "e5"]);

function material(board: ReturnType<Chess["board"]>, color: "w" | "b"): number {
  return board.flat().reduce((total, piece) => {
    if (!piece || piece.color !== color) return total;
    return total + PIECE_VALUES[piece.type];
  }, 0);
}

function sanLine(fen: string, moves: string[]): string[] {
  const position = new Chess(fen);
  const san: string[] = [];
  for (const uci of moves.slice(0, 8)) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) break;
    try {
      const move = position.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        ...(uci[4] ? { promotion: uci[4] as PieceSymbol } : {})
      });
      san.push(move.san);
    } catch { break; }
  }
  return san;
}

/** Produces transparent move explanations from a legal Stockfish PV and verifiable board facts.
 * It does not claim to reveal Stockfish's internal reasoning or prove a move is uniquely best.
 */
export function explainPrincipalVariation(input: {
  fen: string;
  pv: string[];
  rank: number;
  depth?: number | null;
  score?: UciScore;
  language?: ExplanationLanguage;
}): PrincipalVariationExplanation | null {
  const language = input.language ?? "en";
  const position = new Chess(input.fen);
  const mover = position.turn();
  const beforeBoard = position.board();
  const uci = input.pv[0];
  if (!uci || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;

  try {
    const move = position.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      ...(uci[4] ? { promotion: uci[4] as PieceSymbol } : {})
    });
    const afterBoard = position.board();
    const pieceName = PIECE_NAMES[move.piece];
    const facts: ExplanationFact[] = [];
    const add = (kind: ExplanationFactKind, en: string, hi: string) => facts.push({ kind, text: language === "hi" ? hi : en });

    if (move.captured) add("capture",
      `It captures a ${PIECE_NAMES[move.captured]} on ${move.to}.`,
      `${move.to} पर विरोधी का ${PIECE_NAMES[move.captured]} मारता है।`);
    if (position.isCheckmate()) add("mate", "This move delivers checkmate.", "यह चाल चेकमेट देती है।");
    else if (position.isCheck()) add("check", "This move gives check and forces the opponent to respond to the king threat.", "यह चाल चेक देती है और प्रतिद्वंद्वी को राजा के खतरे का जवाब देना पड़ता है।");
    if (move.flags.includes("k") || move.flags.includes("q")) add("castle",
      "It castles, moving the king to safety while bringing a rook toward the center.",
      "यह कैसलिंग है: राजा सुरक्षित स्थान पर जाता है और rook खेल में आता है।");
    if (move.promotion) add("promotion",
      `The pawn promotes to a ${PIECE_NAMES[move.promotion]}.`,
      `प्यादा ${PIECE_NAMES[move.promotion]} में प्रमोट होता है।`);
    if ((move.piece === "n" || move.piece === "b") && move.from[1] === (mover === "w" ? "1" : "8")) {
      add("development", "It develops a minor piece from its starting rank.", "यह एक हल्के मोहरे को शुरुआती पंक्ति से विकसित करता है।");
    }
    if (CENTER.has(move.to) && !CENTER.has(move.from)) add("center",
      `It places a piece on the central square ${move.to}.`,
      `यह मोहरे को केंद्रीय खाने ${move.to} पर रखता है।`);

    const ownBefore = material(beforeBoard, mover);
    const ownAfter = material(afterBoard, mover);
    const enemyBefore = material(beforeBoard, mover === "w" ? "b" : "w");
    const enemyAfter = material(afterBoard, mover === "w" ? "b" : "w");
    const materialSwing = (ownAfter - ownBefore) - (enemyAfter - enemyBefore);
    if (materialSwing > 0 && !move.captured && !move.promotion) add("material",
      `The resulting board has a material swing of approximately +${materialSwing} pawn-equivalents for the moving side.`,
      `नई स्थिति में चलने वाले पक्ष को लगभग +${materialSwing} प्यादा-मूल्य का सामग्री लाभ है।`);

    const score = input.score
      ? input.score.kind === "mate" ? `M${input.score.value}` : `${(input.score.value / 100).toFixed(2)} pawns`
      : "not supplied";
    const summary = language === "hi"
      ? `Stockfish की principal variation में पहली चाल ${move.san} है। यह ${pieceName} को ${move.to} पर ले जाती है।`
      : `Stockfish's principal variation starts with ${move.san}: the ${pieceName} moves from ${move.from} to ${move.to}.`;
    const continuation = sanLine(input.fen, input.pv);
    const caveat = language === "hi"
      ? `यह व्याख्या कानूनी बोर्ड तथ्यों और खोजी गई चालों पर आधारित है। इंजन की आंतरिक reasoning का पूरा खुलासा नहीं करती। रैंक #${input.rank}, depth ${input.depth ?? "—"} पर खोज का परिणाम है; यह हर संभव continuation में सर्वोत्तम होने की गारंटी नहीं है।`
      : `This explanation reports legal board facts and the searched line; it does not expose Stockfish's internal reasoning. Rank #${input.rank} is the engine's result at depth ${input.depth ?? "—"}, not a guarantee of best play across every possible continuation.`;

    return {
      language, moveSan: move.san, pieceName, rank: input.rank,
      depth: input.depth ?? null, engineScore: score, summary, facts,
      continuation, caveat, source: "stockfish-pv-and-legal-board-facts"
    };
  } catch {
    return null;
  }
}
