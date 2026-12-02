import type { OpponentGame } from "./opponent-intelligence";

export interface OpeningLine {
  id: string;
  color: "w" | "b";
  label: string;
  eco: string | null;
  moves: string[];
  games: number;
  wins: number;
  draws: number;
  losses: number;
  scoreRate: number;
  frequencyPct: number;
}

export interface OpeningDrillCandidate {
  san: string;
  games: number;
  percentage: number;
}

export interface OpeningRecallDrill {
  id: string;
  color: "w" | "b";
  prefix: string[];
  games: number;
  candidates: OpeningDrillCandidate[];
}

export interface OpeningInsights {
  player: string;
  games: number;
  whiteGames: number;
  blackGames: number;
  lines: OpeningLine[];
  drills: OpeningRecallDrill[];
  note: string;
}

const normalize = (value: string) => value.trim().toLocaleLowerCase();

function playerResult(game: OpponentGame, playerIsWhite: boolean): "win" | "draw" | "loss" | "unknown" {
  if (game.result === "*") return "unknown";
  if (game.result === "1/2-1/2") return "draw";
  return (game.result === "1-0") === playerIsWhite ? "win" : "loss";
}

/**
 * Summarizes the first four full moves exactly as supplied in the PGN.
 * It does not infer ECO codes or assign an opening name to an unlabeled line.
 */
export function buildOpeningInsights(games: OpponentGame[], player: string): OpeningInsights {
  const who = normalize(player);
  const played = games.filter((game) =>
    normalize(game.white) === who || normalize(game.black) === who
  );
  const lineGroups = new Map<string, {
    color: "w" | "b"; label: string; eco: string | null; moves: string[];
    games: number; wins: number; draws: number; losses: number;
  }>();
  const drillGroups = new Map<string, {
    color: "w" | "b"; prefix: string[]; seenGames: Set<number>; counts: Map<string, Set<number>>;
  }>();
  let whiteGames = 0;
  let blackGames = 0;

  played.forEach((game, gameIndex) => {
    const playerIsWhite = normalize(game.white) === who;
    const color = playerIsWhite ? "w" : "b";
    if (playerIsWhite) whiteGames += 1;
    else blackGames += 1;

    const openingPlies = game.observations.filter((move) => move.moveNumber <= 4);
    const moves = openingPlies.map((move) => move.san);
    if (moves.length === 8) {
      const label = game.opening || (game.eco ? `ECO ${game.eco}` : "Unlabelled PGN line");
      const key = `${color}|${moves.join(" ")}`;
      const group = lineGroups.get(key) ?? {
        color, label, eco: game.eco, moves, games: 0, wins: 0, draws: 0, losses: 0
      };
      group.games += 1;
      const result = playerResult(game, playerIsWhite);
      if (result === "win") group.wins += 1;
      if (result === "draw") group.draws += 1;
      if (result === "loss") group.losses += 1;
      lineGroups.set(key, group);
    }

    // The recall prompt is the player's fifth move, after the first four full moves.
    const nextMove = game.observations.find((move) =>
      normalize(move.player) === who && move.moveNumber === 5
    );
    if (moves.length === 8 && nextMove) {
      const key = `${color}|${moves.join(" ")}`;
      const group = drillGroups.get(key) ?? {
        color, prefix: moves, seenGames: new Set<number>(), counts: new Map<string, Set<number>>()
      };
      group.seenGames.add(gameIndex);
      const samples = group.counts.get(nextMove.san) ?? new Set<number>();
      samples.add(gameIndex);
      group.counts.set(nextMove.san, samples);
      drillGroups.set(key, group);
    }
  });

  const denominatorForColor = (color: "w" | "b") => color === "w" ? whiteGames : blackGames;
  const lines: OpeningLine[] = [...lineGroups.entries()].map(([id, group]) => {
    const decided = group.wins + group.draws + group.losses;
    return {
      id, color: group.color, label: group.label, eco: group.eco, moves: group.moves,
      games: group.games, wins: group.wins, draws: group.draws, losses: group.losses,
      scoreRate: decided ? Math.round((group.wins + group.draws / 2) / decided * 100) : 0,
      frequencyPct: Math.round(group.games / Math.max(1, denominatorForColor(group.color)) * 100)
    };
  }).sort((a, b) => b.games - a.games || a.label.localeCompare(b.label)).slice(0, 8);

  const drills: OpeningRecallDrill[] = [...drillGroups.entries()].map(([id, group]) => ({
    id, color: group.color, prefix: group.prefix, games: group.seenGames.size,
    candidates: [...group.counts.entries()]
      .map(([san, samples]) => ({ san, games: samples.size, percentage: Math.round(samples.size / group.seenGames.size * 100) }))
      .sort((a, b) => b.games - a.games || a.san.localeCompare(b.san))
  })).filter((drill) => drill.games >= 2)
    .sort((a, b) => b.games - a.games || a.id.localeCompare(b.id)).slice(0, 5);

  return {
    player, games: played.length, whiteGames, blackGames, lines, drills,
    note: "Derived only from supplied PGNs. Lines show recorded move order, not independently classified opening theory. Recall percentages are observed frequencies, not engine recommendations."
  };
}
