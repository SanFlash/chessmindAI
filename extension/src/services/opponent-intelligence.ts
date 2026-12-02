import { Chess } from "chess.js";

export interface OpponentGame {
  white: string;
  black: string;
  result: "1-0" | "0-1" | "1/2-1/2" | "*";
  date: string | null;
  eco: string | null;
  opening: string | null;
  plies: number;
  whiteFirstMove: string | null;
  blackFirstMove: string | null;
}

export interface OpeningTendency {
  name: string;
  eco: string | null;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  percentage: number;
}

export interface FirstMoveTendency {
  move: string;
  games: number;
  percentage: number;
}

export interface OpponentReport {
  player: string;
  games: number;
  whiteGames: number;
  blackGames: number;
  wins: number;
  draws: number;
  losses: number;
  decisiveGames: number;
  winRate: number | null;
  scoreRate: number;
  averagePlies: number;
  openings: OpeningTendency[];
  firstMoves: { white: FirstMoveTendency[]; black: FirstMoveTendency[] };
  confidence: "insufficient" | "low" | "moderate" | "strong";
  confidenceLabel: string;
  dateRange: { from: string | null; to: string | null };
}

export interface PgnCorpusResult {
  games: OpponentGame[];
  reports: OpponentReport[];
  skipped: number;
}

/** Parse a multi-game PGN export. Each game is isolated so one malformed record cannot hide the rest. */
export function parsePgnCorpus(source: string): PgnCorpusResult {
  const text = source.replace(/^\uFEFF/, "").trim();
  if (!text) return { games: [], reports: [], skipped: 0 };
  const starts = [...text.matchAll(/^\[Event\s/gm)].map((match) => match.index ?? 0);
  const chunks = starts.length > 1
    ? starts.map((start, index) => text.slice(start, starts[index + 1] ?? text.length).trim()).filter(Boolean)
    : [text];
  const games: OpponentGame[] = [];
  let skipped = 0;

  for (const chunk of chunks) {
    try {
      const chess = new Chess();
      chess.loadPgn(chunk);
      const headers = chess.getHeaders();
      const history = chess.history();
      const resultText = headers.Result ?? (chess.isCheckmate() || chess.isDraw() ? (chess.isDraw() ? "1/2-1/2" : "*") : "*");
      const result = resultText === "1-0" || resultText === "0-1" || resultText === "1/2-1/2" ? resultText : "*";
      games.push({
        white: headers.White?.trim() || "Unknown",
        black: headers.Black?.trim() || "Unknown",
        result,
        date: headers.Date && !headers.Date.includes("?") ? headers.Date : null,
        eco: headers.ECO || null,
        opening: headers.Opening || headers["Variation"] || null,
        plies: history.length,
        whiteFirstMove: history[0] ?? null,
        blackFirstMove: history[1] ?? null
      });
    } catch {
      skipped += 1;
    }
  }
  return { games, reports: buildOpponentReports(games), skipped };
}

export function buildOpponentReports(games: OpponentGame[]): OpponentReport[] {
  const names = new Map<string, string>();
  for (const game of games) {
    if (game.white !== "Unknown") names.set(game.white.toLocaleLowerCase(), game.white);
    if (game.black !== "Unknown") names.set(game.black.toLocaleLowerCase(), game.black);
  }
  return [...names.entries()].map(([key, player]) => {
    const played = games.filter((game) => game.white.toLocaleLowerCase() === key || game.black.toLocaleLowerCase() === key);
    let wins = 0, draws = 0, losses = 0, whiteGames = 0, blackGames = 0, totalPlies = 0;
    const openingMap = new Map<string, { name: string; eco: string | null; games: number; wins: number; draws: number; losses: number }>();
    const firstWhite = new Map<string, number>();
    const firstBlack = new Map<string, number>();
    const dates = played.map((game) => game.date).filter((date): date is string => Boolean(date)).sort();
    for (const game of played) {
      const isWhite = game.white.toLocaleLowerCase() === key;
      const result = game.result === "*" ? "unknown" : game.result === "1/2-1/2" ? "draw" :
        (game.result === "1-0") === isWhite ? "win" : "loss";
      if (isWhite) whiteGames++; else blackGames++;
      if (result === "win") wins++; else if (result === "draw") draws++; else if (result === "loss") losses++;
      totalPlies += game.plies;
      const openingName = game.opening || (game.eco ? `ECO ${game.eco}` : "Unclassified opening");
      const openingKey = `${game.eco ?? ""}| ${openingName}`;
      const entry = openingMap.get(openingKey) ?? { name: openingName, eco: game.eco, games: 0, wins: 0, draws: 0, losses: 0 };
      entry.games++;
      if (result === "win") entry.wins++; else if (result === "draw") entry.draws++; else if (result === "loss") entry.losses++;
      openingMap.set(openingKey, entry);
      const first = isWhite ? game.whiteFirstMove : game.blackFirstMove;
      if (first) {
        const bucket = isWhite ? firstWhite : firstBlack;
        bucket.set(first, (bucket.get(first) ?? 0) + 1);
      }
    }
    const knownResults = wins + draws + losses;
    const toTendencies = (map: Map<string, number>): FirstMoveTendency[] => [...map.entries()]
      .map(([move, count]) => ({ move, games: count, percentage: Math.round(count / Math.max(1, played.length) * 100) }))
      .sort((a, b) => b.games - a.games || a.move.localeCompare(b.move)).slice(0, 5);
    const openings = [...openingMap.values()].map((item) => ({
      ...item,
      percentage: Math.round(item.games / Math.max(1, played.length) * 100)
    })).sort((a, b) => b.games - a.games || a.name.localeCompare(b.name)).slice(0, 6);
    const confidence: OpponentReport["confidence"] = played.length < 3 ? "insufficient" : played.length < 10 ? "low" : played.length < 30 ? "moderate" : "strong";
    return {
      player, games: played.length, whiteGames, blackGames, wins, draws, losses,
      decisiveGames: wins + losses,
      winRate: wins + losses ? Math.round(wins / (wins + losses) * 100) : null,
      scoreRate: knownResults ? Math.round((wins + draws / 2) / knownResults * 100) : 0,
      averagePlies: played.length ? Math.round(totalPlies / played.length) : 0,
      openings,
      firstMoves: { white: toTendencies(firstWhite), black: toTendencies(firstBlack) },
      confidence,
      confidenceLabel: confidence === "insufficient" ? "Insufficient sample" : confidence === "low" ? "Low confidence" : confidence === "moderate" ? "Preliminary pattern" : "Stronger descriptive sample",
      dateRange: { from: dates[0] ?? null, to: dates[dates.length - 1] ?? null }
    };
  }).sort((a, b) => b.games - a.games || a.player.localeCompare(b.player));
}
