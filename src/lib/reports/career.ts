import type { Json } from "@/types/database";
import { type Format, parseSettings } from "../domain";
import { computeStandings, type RankedRow } from "../standings";
import {
  headToHead,
  type HeadToHead,
  highlights,
  type Placement,
  placements,
  type PlayerGame,
  playerGames,
  type ReportMatch,
  sortMatches,
  streaks,
  type Streaks,
} from "./tournament";

export interface HistoryTournament {
  id: number;
  name: string;
  format: string;
  status: string;
  settings: Json;
  champion_player_id: number | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
}

export interface HistoryParticipant {
  tournament_id: number;
  player_id: number;
  group_label: string | null;
}

export type HistoryMatch = ReportMatch & { tournament_id: number };

/** Tudo o que os relatórios de carreira precisam (torneios do organizador, fora rascunhos). */
export interface RosterHistory {
  tournaments: HistoryTournament[];
  participants: HistoryParticipant[];
  matches: HistoryMatch[];
}

export type Names = ReadonlyMap<number, string>;

export const tournamentDate = (t: HistoryTournament) => t.finished_at ?? t.started_at ?? t.created_at;

/** Aproveitamento: pontos ganhos / pontos possíveis (3 por jogo). */
export const winRate = (w: number, d: number, played: number) => (played ? ((w * 3 + d) / (played * 3)) * 100 : 0);

export interface TournamentSummary {
  tournament: HistoryTournament;
  format: Format;
  matches: HistoryMatch[];
  playerIds: number[];
  ranking: Record<string, RankedRow[]>;
  placements: Map<number, Placement>;
}

/** Classificação e colocações de cada torneio, calculadas uma vez. */
export function summarizeTournaments(history: RosterHistory, names: Names): TournamentSummary[] {
  return history.tournaments.map((t) => {
    const format = t.format as Format;
    const settings = parseSettings(t.settings);
    const matches = history.matches.filter((m) => m.tournament_id === t.id);
    const parts = history.participants.filter((p) => p.tournament_id === t.id);
    const ranking = computeStandings(
      parts.map((p) => ({
        id: p.player_id,
        name: names.get(p.player_id) ?? "?",
        nickname: null,
        team_name: null,
        group_label: p.group_label,
      })),
      matches,
      settings.tiebreakers,
      { win: settings.points_win, draw: settings.points_draw },
    );
    return {
      tournament: t,
      format,
      matches,
      playerIds: parts.map((p) => p.player_id),
      ranking,
      placements: placements(format, matches, ranking),
    };
  });
}

export type Period = "all" | "12m" | "year";

export interface RankingFilters {
  period: Period;
  format: Format | "all";
}

export function filterTournaments(summaries: readonly TournamentSummary[], filters: RankingFilters, now = new Date()) {
  const from =
    filters.period === "12m"
      ? new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
      : filters.period === "year"
        ? new Date(now.getFullYear(), 0, 1)
        : null;
  return summaries.filter(
    (s) =>
      (filters.format === "all" || s.format === filters.format) &&
      (!from || new Date(tournamentDate(s.tournament)) >= from),
  );
}

export interface CareerRow {
  playerId: number;
  tournaments: number;
  titles: number;
  vices: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  winRate: number;
  goalsPerGame: number;
}

/** Ranking geral do elenco no período/formato escolhidos. */
export function rankingRows(summaries: readonly TournamentSummary[], filters: RankingFilters, now = new Date()): CareerRow[] {
  const rows = new Map<number, CareerRow>();
  const row = (id: number) => {
    let r = rows.get(id);
    if (!r) {
      r = {
        playerId: id,
        tournaments: 0,
        titles: 0,
        vices: 0,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        winRate: 0,
        goalsPerGame: 0,
      };
      rows.set(id, r);
    }
    return r;
  };

  for (const s of filterTournaments(summaries, filters, now)) {
    const finished = s.tournament.status === "finished";
    for (const id of s.playerIds) {
      const r = row(id);
      r.tournaments++;
      if (finished && s.tournament.champion_player_id === id) r.titles++;
      if (finished && s.placements.get(id)?.position === 2) r.vices++;
      for (const g of playerGames(s.matches, id)) {
        r.played++;
        r.goalsFor += g.goalsFor;
        r.goalsAgainst += g.goalsAgainst;
        if (g.outcome === "W") r.wins++;
        else if (g.outcome === "D") r.draws++;
        else r.losses++;
      }
    }
  }
  for (const r of rows.values()) {
    r.goalDifference = r.goalsFor - r.goalsAgainst;
    r.winRate = winRate(r.wins, r.draws, r.played);
    r.goalsPerGame = r.played ? r.goalsFor / r.played : 0;
  }
  return [...rows.values()].sort(
    (a, b) => b.titles - a.titles || b.winRate - a.winRate || b.goalDifference - a.goalDifference || b.played - a.played,
  );
}

export interface TournamentLine {
  tournament: HistoryTournament;
  format: Format;
  placement: Placement | null;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  winRate: number;
}

export interface OpponentRecord {
  opponentId: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface PlayerProfile {
  lines: TournamentLine[];
  games: PlayerGame<HistoryMatch>[];
  streaks: Streaks;
  biggestWin: PlayerGame<HistoryMatch> | null;
  biggestLoss: PlayerGame<HistoryMatch> | null;
  mostBeaten: OpponentRecord | null;
  nemesis: OpponentRecord | null;
  vices: number;
  podiums: number;
}

const byDate = (a: TournamentSummary, b: TournamentSummary) =>
  tournamentDate(a.tournament).localeCompare(tournamentDate(b.tournament));

/** Perfil completo de um jogador em todos os torneios. */
export function playerProfile(summaries: readonly TournamentSummary[], playerId: number): PlayerProfile {
  const mine = summaries.filter((s) => s.playerIds.includes(playerId)).sort(byDate);
  const games: PlayerGame<HistoryMatch>[] = [];
  const lines: TournamentLine[] = [];

  for (const s of mine) {
    const g = playerGames(s.matches, playerId);
    games.push(...g);
    const w = g.filter((x) => x.outcome === "W").length;
    const d = g.filter((x) => x.outcome === "D").length;
    lines.push({
      tournament: s.tournament,
      format: s.format,
      placement: s.placements.get(playerId) ?? null,
      played: g.length,
      wins: w,
      draws: d,
      losses: g.length - w - d,
      goalsFor: g.reduce((x, y) => x + y.goalsFor, 0),
      goalsAgainst: g.reduce((x, y) => x + y.goalsAgainst, 0),
      winRate: winRate(w, d, g.length),
    });
  }

  let biggestWin: PlayerGame<HistoryMatch> | null = null;
  let biggestLoss: PlayerGame<HistoryMatch> | null = null;
  const opp = new Map<number, OpponentRecord>();
  for (const g of games) {
    const margin = g.goalsFor - g.goalsAgainst;
    if (margin > 0 && (!biggestWin || margin > biggestWin.goalsFor - biggestWin.goalsAgainst)) biggestWin = g;
    if (margin < 0 && (!biggestLoss || margin < biggestLoss.goalsFor - biggestLoss.goalsAgainst)) biggestLoss = g;
    const o = opp.get(g.opponentId) ?? { opponentId: g.opponentId, played: 0, wins: 0, draws: 0, losses: 0 };
    o.played++;
    if (g.outcome === "W") o.wins++;
    else if (g.outcome === "D") o.draws++;
    else o.losses++;
    opp.set(g.opponentId, o);
  }
  const records = [...opp.values()];
  const mostBeaten = records
    .filter((r) => r.wins > 0)
    .sort((a, b) => b.wins - a.wins || a.losses - b.losses || b.played - a.played)[0] ?? null;
  const nemesis = records
    .filter((r) => r.losses > 0)
    .sort((a, b) => b.losses - a.losses || a.wins - b.wins || b.played - a.played)[0] ?? null;

  const finishedLines = lines.filter((l) => l.tournament.status === "finished");
  return {
    lines: lines.reverse(), // mais recente primeiro
    games,
    streaks: streaks(games),
    biggestWin,
    biggestLoss,
    mostBeaten,
    nemesis,
    vices: finishedLines.filter((l) => l.placement?.position === 2).length,
    podiums: finishedLines.filter((l) => (l.placement?.position ?? 99) <= 3).length,
  };
}

export interface RivalryBlock {
  tournament: HistoryTournament;
  games: PlayerGame<HistoryMatch>[];
}

export interface Rivalry extends HeadToHead<HistoryMatch> {
  byTournament: RivalryBlock[];
  /** torneios em que cada um terminou à frente do outro */
  aheadA: number;
  aheadB: number;
}

/** Retrospecto entre dois jogadores em todos os torneios. */
export function rivalry(summaries: readonly TournamentSummary[], a: number, b: number): Rivalry {
  const both = summaries.filter((s) => s.playerIds.includes(a) && s.playerIds.includes(b)).sort(byDate);
  const all = sortMatches(both.flatMap((s) => s.matches));
  const h2h = headToHead(all, a, b);
  let aheadA = 0;
  let aheadB = 0;
  for (const s of both) {
    if (s.tournament.status !== "finished") continue;
    const pa = s.placements.get(a)?.position;
    const pb = s.placements.get(b)?.position;
    if (pa === undefined || pb === undefined || pa === pb) continue;
    if (pa < pb) aheadA++;
    else aheadB++;
  }
  return {
    ...h2h,
    // jogos na ordem dos torneios (sortMatches só ordena dentro de um torneio)
    games: both.flatMap((s) => headToHead(s.matches, a, b).games),
    byTournament: both
      .map((s) => ({ tournament: s.tournament, games: headToHead(s.matches, a, b).games }))
      .filter((x) => x.games.length > 0)
      .reverse(),
    aheadA,
    aheadB,
  };
}

export interface GalleryEntry {
  tournament: HistoryTournament;
  format: Format;
  championId: number | null;
  viceId: number | null;
  thirdId: number | null;
  bestAttack: { playerId: number; goals: number } | null;
  games: number;
  goals: number;
  players: number;
}

/** Linha do tempo dos torneios encerrados (mais recente primeiro). */
export function championsGallery(summaries: readonly TournamentSummary[]): GalleryEntry[] {
  return summaries
    .filter((s) => s.tournament.status === "finished")
    .sort(byDate)
    .reverse()
    .map((s) => {
      const h = highlights(s.matches);
      const at = (pos: number) => [...s.placements].find(([, p]) => p.position === pos)?.[0] ?? null;
      return {
        tournament: s.tournament,
        format: s.format,
        championId: s.tournament.champion_player_id ?? at(1),
        viceId: at(2),
        thirdId: at(3),
        bestAttack: h.bestAttack ? { playerId: h.bestAttack.playerId, goals: h.bestAttack.goals } : null,
        games: h.games,
        goals: h.totalGoals,
        players: s.playerIds.length,
      };
    });
}
