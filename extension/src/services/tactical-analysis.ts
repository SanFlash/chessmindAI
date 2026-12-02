import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";

export type TacticalMotif = "fork-candidate" | "pin" | "skewer-candidate" | "discovered-attack" | "loose-piece" | "double-check" | "overloaded-defender" | "removal-of-defender-candidate" | "clearance-candidate";
export interface TacticalFinding {
  id: string;
  motif: TacticalMotif;
  attacker: Square;
  targets: Square[];
  color: Color;
  explanation: string;
  confidence: "geometric" | "attack-map";
}

const value: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const files = "abcdefgh";
const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]] as const;
const inside = (f: number, r: number) => f >= 0 && f < 8 && r >= 1 && r <= 8;
const squareAt = (f: number, r: number) => `${files[f]}${r}` as Square;
const sliderMatches = (type: PieceSymbol, diagonal: boolean) => type === "q" || (diagonal ? type === "b" : type === "r");

function raySquares(from: Square, df: number, dr: number): Square[] {
  const f0 = files.indexOf(from[0]);
  const r0 = Number(from[1]);
  const result: Square[] = [];
  let f = f0 + df;
  let r = r0 + dr;
  while (inside(f, r)) { result.push(squareAt(f, r)); f += df; r += dr; }
  return result;
}

/** Tactical candidates are geometric/attack-map observations, not proof of a forced win. */
export function detectTactics(fen: string, previousFen?: string): TacticalFinding[] {
  const game = new Chess(fen);
  const findings: TacticalFinding[] = [];
  const seen = new Set<string>();
  const add = (finding: TacticalFinding) => {
    const key = `${finding.motif}:${finding.attacker}:${finding.targets.slice().sort().join(",")}`;
    if (!seen.has(key)) { seen.add(key); findings.push(finding); }
  };
  const board = game.board().flat().filter((piece): piece is NonNullable<typeof piece> => piece !== null);

  // Fork candidates: one piece attacks at least two high-value enemy targets.
  for (const piece of board) {
    const targets = board.filter((target) => target.color !== piece.color && value[target.type] >= 3 && game.attackers(target.square, piece.color).includes(piece.square));
    if (targets.length >= 2 && targets.some((target) => target.type === "q" || target.type === "k" || target.type === "r")) {
      add({ id: `fork:${piece.square}`, motif: "fork-candidate", attacker: piece.square, targets: targets.map((target) => target.square), color: piece.color, explanation: `${piece.type.toUpperCase()} attacks multiple valuable enemy pieces; verify whether the targets can safely respond.`, confidence: "attack-map" });
    }
  }

  // Absolute pins: king, one friendly blocker, then an enemy compatible slider.
  for (const color of ["w", "b"] as const) {
    const king = board.find((piece) => piece.color === color && piece.type === "k");
    if (!king) continue;
    for (const [df, dr] of dirs) {
      const ray = raySquares(king.square, df, dr);
      const first = ray.findIndex((sq) => game.get(sq));
      if (first < 0) continue;
      const blockerSquare = ray[first];
      const blocker = game.get(blockerSquare);
      if (!blocker || blocker.color !== color) continue;
      const secondSquare = ray.slice(first + 1).find((sq) => game.get(sq));
      if (!secondSquare) continue;
      const pinner = game.get(secondSquare);
      if (pinner && pinner.color !== color && sliderMatches(pinner.type, df !== 0 && dr !== 0)) {
        add({ id: `pin:${secondSquare}:${blockerSquare}`, motif: "pin", attacker: secondSquare, targets: [blockerSquare, king.square], color: pinner.color, explanation: `${pinner.type.toUpperCase()} pins the ${blocker.type.toUpperCase()} on the king’s line.`, confidence: "geometric" });
      }
    }
  }

  // Skewer candidates: slider attacks a high-value enemy piece with its king behind it.
  for (const piece of board.filter((item) => ["b", "r", "q"].includes(item.type))) {
    for (const [df, dr] of dirs) {
      if (!sliderMatches(piece.type, df !== 0 && dr !== 0)) continue;
      const ray = raySquares(piece.square, df, dr);
      const firstSquare = ray.find((sq) => game.get(sq));
      if (!firstSquare) continue;
      const firstPiece = game.get(firstSquare);
      if (!firstPiece || firstPiece.color === piece.color || value[firstPiece.type] < 5 || firstPiece.type === "k") continue;
      const secondSquare = ray.slice(ray.indexOf(firstSquare) + 1).find((sq) => game.get(sq));
      const secondPiece = secondSquare ? game.get(secondSquare) : undefined;
      if (secondPiece?.color === firstPiece.color && secondPiece.type === "k") {
        add({ id: `skewer:${piece.square}:${firstSquare}`, motif: "skewer-candidate", attacker: piece.square, targets: [firstSquare, secondSquare!], color: piece.color, explanation: `${piece.type.toUpperCase()} attacks a high-value piece with the enemy king behind it.`, confidence: "geometric" });
      }
    }
  }

  // Loose pieces: currently attacked and not defended by any friendly piece.
  for (const piece of board.filter((item) => item.type !== "k" && item.type !== "p")) {
    const enemy = piece.color === "w" ? "b" : "w";
    const attackers = game.attackers(piece.square, enemy);
    const defenders = game.attackers(piece.square, piece.color);
    if (attackers.length > 0 && defenders.length === 0) {
      add({ id: `loose:${piece.square}`, motif: "loose-piece", attacker: attackers[0], targets: [piece.square], color: enemy, explanation: `${piece.type.toUpperCase()} on ${piece.square} is attacked and has no piece defenders in the current attack map.`, confidence: "attack-map" });
    }
  }


  // Double check: two distinct enemy pieces currently attack the side-to-move king.
  const checkedColor = game.turn();
  const checkedKing = board.find((piece) => piece.color === checkedColor && piece.type === "k");
  if (checkedKing) {
    const checkingPieces = game.attackers(checkedKing.square, checkedColor === "w" ? "b" : "w");
    if (checkingPieces.length >= 2) {
      add({
        id: `double-check:${checkedKing.square}`,
        motif: "double-check",
        attacker: checkingPieces[0],
        targets: [checkedKing.square, ...checkingPieces.slice(1)],
        color: checkedColor === "w" ? "b" : "w",
        explanation: `The king on ${checkedKing.square} is attacked by ${checkingPieces.length} separate pieces; verify the forced king response.`,
        confidence: "attack-map"
      });
    }
  }

  // Overloaded defender: one friendly piece is the sole defender of multiple
  // valuable pieces which are themselves under attack.
  for (const color of ["w", "b"] as const) {
    const attackedValuables = board.filter((piece) =>
      piece.color === color && value[piece.type] >= 3 && piece.type !== "k" &&
      game.attackers(piece.square, color === "w" ? "b" : "w").length > 0
    );
    const soleDefenderCounts = new Map<Square, Square[]>();
    for (const target of attackedValuables) {
      const defenders = game.attackers(target.square, color);
      if (defenders.length !== 1) continue;
      const defender = defenders[0];
      const list = soleDefenderCounts.get(defender) ?? [];
      list.push(target.square);
      soleDefenderCounts.set(defender, list);
    }
    for (const [defenderSquare, targets] of soleDefenderCounts) {
      if (targets.length >= 2) {
        add({
          id: `overloaded:${defenderSquare}`,
          motif: "overloaded-defender",
          attacker: defenderSquare,
          targets,
          color,
          explanation: `The piece on ${defenderSquare} is the sole defender of multiple attacked valuable pieces; its defensive duties may conflict.`,
          confidence: "attack-map"
        });
      }
    }
  }

  // Removal-of-defender candidates: the only defender of an attacked valuable
  // piece is itself attacked by the opponent.
  for (const target of board.filter((piece) => piece.type !== "k" && value[piece.type] >= 3)) {
    const enemy = target.color === "w" ? "b" : "w";
    if (!game.attackers(target.square, enemy).length) continue;
    const defenders = game.attackers(target.square, target.color);
    if (defenders.length !== 1) continue;
    const defenderSquare = defenders[0];
    const defender = game.get(defenderSquare);
    if (!defender || !game.attackers(defenderSquare, enemy).length) continue;
    if (value[defender.type] > value[target.type]) continue;
    add({
      id: `remove-defender:${defenderSquare}:${target.square}`,
      motif: "removal-of-defender-candidate",
      attacker: defenderSquare,
      targets: [defenderSquare, target.square],
      color: enemy,
      explanation: `The sole defender on ${defenderSquare} is attacked while protecting the attacked ${target.type.toUpperCase()} on ${target.square}; check whether removing or diverting it wins material.`,
      confidence: "attack-map"
    });
  }

  // Discovered attack: an existing friendly slider newly attacks a valuable target after the last move.
  if (previousFen) {
    const previous = new Chess(previousFen);
    const movedSide: Color = game.turn() === "w" ? "b" : "w";
    for (const target of board.filter((piece) => piece.color !== movedSide && (piece.type === "q" || piece.type === "r" || piece.type === "k"))) {
      const oldAttackers = new Set(previous.attackers(target.square, movedSide));
      const newAttackers = game.attackers(target.square, movedSide);
      for (const attackerSquare of newAttackers) {
        const attacker = game.get(attackerSquare);
        if (oldAttackers.has(attackerSquare) || !attacker || attacker.color !== movedSide || !["b", "r", "q"].includes(attacker.type)) continue;
        add({ id: `discovered:${attackerSquare}:${target.square}`, motif: "discovered-attack", attacker: attackerSquare, targets: [target.square], color: movedSide, explanation: `A ${attacker.type.toUpperCase()} now attacks ${target.type.toUpperCase()} on ${target.square}; this attack was not present before the last move.`, confidence: "attack-map" });
        const fromSquares = previous.board().flatMap((row, rankIndex) => row.flatMap((piece, fileIndex) => {
          if (!piece || piece.color !== movedSide) return [];
          const square = squareAt(fileIndex, 8 - rankIndex);
          return game.get(square) ? [] : [square];
        }));
        const f0 = files.indexOf(attackerSquare[0]), r0 = Number(attackerSquare[1]);
        const f1 = files.indexOf(target.square[0]), r1 = Number(target.square[1]);
        const df = Math.sign(f1 - f0), dr = Math.sign(r1 - r0);
        const aligned = f0 === f1 || r0 === r1 || Math.abs(f1 - f0) === Math.abs(r1 - r0);
        if (aligned && (df !== 0 || dr !== 0)) {
          let f = f0 + df, r = r0 + dr;
          while (inside(f, r) && (f !== f1 || r !== r1)) {
            const square = squareAt(f, r);
            if (fromSquares.includes(square)) {
              add({ id: `clearance:${attackerSquare}:${target.square}:${square}`, motif: "clearance-candidate", attacker: attackerSquare, targets: [square, target.square], color: movedSide, explanation: `The last move vacated ${square}, opening this slider's line toward the ${target.type.toUpperCase()} on ${target.square}.`, confidence: "geometric" });
              break;
            }
            f += df; r += dr;
          }
        }
      }
    }
  }

  return findings;
}
