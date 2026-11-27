import { type Format, knockoutRoundName, type Match, type Tiebreaker } from "../domain";
import { rankStandings, type RankedRow } from "../standings";

/** Campos de um jogo usados nos relatórios (a página pública não traz todos). */
export type ReportMatch = Pick<
  Match,
  | "id"
  | "stage"
  | "group_label"
  | "round"
  | "position"
  | "leg"
  | "home_player_id"
  | "away_player_id"
  | "home_goals"
  | "away_goals"
  | "home_penalties"
  | "away_penalties"
  | "status"
  | "winner_player_id"
  | "played_at"
>;

export interface ReportPlayer {
  id: number;
  name: string;
  nickname?: string | null;
  team_name?: string | null;
  group_label?: string | null;
}

export type Outcome = "W" | "D" | "L";

/** Um jogo do ponto de vista de um jogador. */
export interface PlayerGame<M extends ReportMatch = ReportMatch> {
  match: M;
  playerId: number;
  opponentId: number;
  goalsFor: number;
  goalsAgainst: number;
  /** resultado no placar (pênaltis não mudam o resultado do jogo) */
  outcome: Outcome;
  penaltiesFor: number | null;
  penaltiesAgainst: number | null;
}

const isFinished = (m: ReportMatch) =>
  m.status === "finished" && m.home_player_id !== null && m.away_player_id !== null && m.home_goals !== null && m.away_goals !== null;

const isTableStage = (m: ReportMatch) => m.stage === "league" || m.stage === "group";

function lastKnockoutRound(matches: readonly ReportMatch[]) {
  let last = -1;
  for (const m of matches) if (m.stage === "knockout" && m.round > last) last = m.round;
  return last;
}

/** Ordem cronológica dos jogos: fase de tabela → mata-mata (3º lugar antes da final). */
export function sortMatches<M extends ReportMatch>(matches: readonly M[]): M[] {
  const last = lastKnockoutRound(matches);
  const phase = (m: ReportMatch) =>
    isTableStage(m) ? m.round : m.stage === "third_place" ? 1000 + last * 2 - 1 : 1000 + m.round * 2;
  return [...matches].sort(
    (a, b) =>
      phase(a) - phase(b) ||
      a.leg - b.leg ||
      (a.played_at ?? "").localeCompare(b.played_at ?? "") ||
      a.position - b.position ||
      a.id - b.id,
  );
}

const outcomeOf = (gf: number, ga: number): Outcome => (gf > ga ? "W" : gf < ga ? "L" : "D");

/** Jogos finalizados de um jogador, em ordem cronológica. */
export function playerGames<M extends ReportMatch>(matches: readonly M[], playerId: number): PlayerGame<M>[] {
  const out: PlayerGame<M>[] = [];
  for (const m of sortMatches(matches)) {
    if (!isFinished(m)) continue;
    const home = m.home_player_id === playerId;
    if (!home && m.away_player_id !== playerId) continue;
    const gf = (home ? m.home_goals : m.away_goals)!;
    const ga = (home ? m.away_goals : m.home_goals)!;
    out.push({
      match: m,
      playerId,
      opponentId: (home ? m.away_player_id : m.home_player_id)!,
      goalsFor: gf,
      goalsAgainst: ga,
      outcome: outcomeOf(gf, ga),
      penaltiesFor: home ? m.home_penalties : m.away_penalties,
      penaltiesAgainst: home ? m.away_penalties : m.home_penalties,
    });
  }
  return out;
}

export interface Streaks {
  bestWin: number;
  bestUnbeaten: number;
  currentWin: number;
  currentUnbeaten: number;
}

/** Sequências de vitórias e de invencibilidade (recorde e atual). */
export function streaks(games: readonly Pick<PlayerGame, "outcome">[]): Streaks {
  let win = 0;
  let unbeaten = 0;
  let bestWin = 0;
  let bestUnbeaten = 0;
  for (const g of games) {
    win = g.outcome === "W" ? win + 1 : 0;
    unbeaten = g.outcome === "L" ? 0 : unbeaten + 1;
    bestWin = Math.max(bestWin, win);
    bestUnbeaten = Math.max(bestUnbeaten, unbeaten);
  }
  return { bestWin, bestUnbeaten, currentWin: win, currentUnbeaten: unbeaten };
}

/** Últimos `n` resultados (mais antigo → mais recente). */
export function form(matches: readonly ReportMatch[], playerId: number, n = 5): Outcome[] {
  return playerGames(matches, playerId)
    .slice(-n)
    .map((g) => g.outcome);
}

export interface HeadToHead<M extends ReportMatch = ReportMatch> {
  games: PlayerGame<M>[];
  winsA: number;
  winsB: number;
  draws: number;
  goalsA: number;
  goalsB: number;
}

/** Confronto direto entre `a` e `b` (jogos do ponto de vista de `a`). */
export function headToHead<M extends ReportMatch>(matches: readonly M[], a: number, b: number): HeadToHead<M> {
  const games = playerGames(matches, a).filter((g) => g.opponentId === b);
  const res: HeadToHead<M> = { games, winsA: 0, winsB: 0, draws: 0, goalsA: 0, goalsB: 0 };
  for (const g of games) {
    res.goalsA += g.goalsFor;
    res.goalsB += g.goalsAgainst;
    if (g.outcome === "W") res.winsA++;
    else if (g.outcome === "L") res.winsB++;
    else res.draws++;
  }
  return res;
}

interface PlayerTotals {
  playerId: number;
  played: number;
  goalsFor: number;
  goalsAgainst: number;
}

function totals(matches: readonly ReportMatch[]): Map<number, PlayerTotals> {
  const map = new Map<number, PlayerTotals>();
  for (const m of matches) {
    if (!isFinished(m)) continue;
    for (const [id, gf, ga] of [
      [m.home_player_id!, m.home_goals!, m.away_goals!],
      [m.away_player_id!, m.away_goals!, m.home_goals!],
    ] as const) {
      const t = map.get(id) ?? { playerId: id, played: 0, goalsFor: 0, goalsAgainst: 0 };
      t.played++;
      t.goalsFor += gf;
      t.goalsAgainst += ga;
      map.set(id, t);
    }
  }
  return map;
}

export interface MatchHighlight<M extends ReportMatch = ReportMatch> {
  match: M;
  /** vencedor no placar (null em empate) */
  winnerId: number | null;
  loserId: number | null;
  goals: number;
  margin: number;
}

export interface Highlights<M extends ReportMatch = ReportMatch> {
  games: number;
  totalGoals: number;
  avgGoals: number;
  draws: number;
  shootouts: number;
  biggestWin: MatchHighlight<M> | null;
  highestScoring: MatchHighlight<M> | null;
  bestAttack: { playerId: number; goals: number; games: number } | null;
  bestDefense: { playerId: number; conceded: number; games: number; perGame: number } | null;
  winStreak: { playerId: number; length: number } | null;
  unbeatenStreak: { playerId: number; length: number } | null;
}

const toHighlight = <M extends ReportMatch>(m: M): MatchHighlight<M> => {
  const h = m.home_goals!;
  const a = m.away_goals!;
  return {
    match: m,
    winnerId: h > a ? m.home_player_id : a > h ? m.away_player_id : null,
    loserId: h > a ? m.away_player_id : a > h ? m.home_player_id : null,
    goals: h + a,
    margin: Math.abs(h - a),
  };
};

/** Destaques e recordes de um conjunto de jogos (um torneio ou uma carreira). */
export function highlights<M extends ReportMatch>(matches: readonly M[]): Highlights<M> {
  const done = sortMatches(matches).filter(isFinished);
  const totalGoals = done.reduce((s, m) => s + m.home_goals! + m.away_goals!, 0);
  const all = done.map(toHighlight);

  // empate no critério → o jogo mais antigo fica
  let biggestWin: MatchHighlight<M> | null = null;
  let highestScoring: MatchHighlight<M> | null = null;
  for (const h of all) {
    if (h.margin > 0 && (!biggestWin || h.margin > biggestWin.margin || (h.margin === biggestWin.margin && h.goals > biggestWin.goals)))
      biggestWin = h;
    if (h.goals > 0 && (!highestScoring || h.goals > highestScoring.goals)) highestScoring = h;
  }

  const t = [...totals(done).values()];
  const bestAttackRow = t.reduce<PlayerTotals | null>(
    (best, r) => (!best || r.goalsFor > best.goalsFor || (r.goalsFor === best.goalsFor && r.played < best.played) ? r : best),
    null,
  );
  const perGame = (r: PlayerTotals) => r.goalsAgainst / r.played;
  const bestDefenseRow = t.reduce<PlayerTotals | null>(
    (best, r) => (!best || perGame(r) < perGame(best) || (perGame(r) === perGame(best) && r.played > best.played) ? r : best),
    null,
  );

  let winStreak: Highlights["winStreak"] = null;
  let unbeatenStreak: Highlights["unbeatenStreak"] = null;
  for (const r of t) {
    const s = streaks(playerGames(done, r.playerId));
    if (s.bestWin > 0 && (!winStreak || s.bestWin > winStreak.length)) winStreak = { playerId: r.playerId, length: s.bestWin };
    if (s.bestUnbeaten > 0 && (!unbeatenStreak || s.bestUnbeaten > unbeatenStreak.length))
      unbeatenStreak = { playerId: r.playerId, length: s.bestUnbeaten };
  }

  return {
    games: done.length,
    totalGoals,
    avgGoals: done.length ? totalGoals / done.length : 0,
    draws: all.filter((h) => h.margin === 0).length,
    shootouts: done.filter((m) => m.home_penalties !== null && m.away_penalties !== null).length,
    biggestWin,
    highestScoring,
    bestAttack: bestAttackRow && bestAttackRow.goalsFor > 0
      ? { playerId: bestAttackRow.playerId, goals: bestAttackRow.goalsFor, games: bestAttackRow.played }
      : null,
    bestDefense: bestDefenseRow
      ? {
          playerId: bestDefenseRow.playerId,
          conceded: bestDefenseRow.goalsAgainst,
          games: bestDefenseRow.played,
          perGame: perGame(bestDefenseRow),
        }
      : null,
    winStreak,
    unbeatenStreak,
  };
}

// ---------------------------------------------------------------------------
// Evolução rodada a rodada (fase de tabela)
// ---------------------------------------------------------------------------

export interface EvolutionSeries {
  playerId: number;
  points: number[];
  positions: number[];
}

export interface Evolution {
  group: string;
  rounds: number[];
  series: EvolutionSeries[];
}

const emptyRow = (p: ReportPlayer): Omit<RankedRow, "position"> => ({
  playerId: p.id,
  name: p.name,
  nickname: p.nickname ?? null,
  teamName: p.team_name ?? null,
  groupLabel: p.group_label ?? null,
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  goalDifference: 0,
  points: 0,
});

/** Pontos acumulados e posição de cada jogador ao fim de cada rodada, por grupo. */
export function evolution(
  matches: readonly ReportMatch[],
  players: readonly ReportPlayer[],
  tiebreakers: readonly Tiebreaker[],
  points: { win: number; draw: number },
): Evolution[] {
  const table = matches.filter(isTableStage);
  if (!table.length) return [];
  const groups = [...new Set(players.map((p) => p.group_label ?? ""))].sort();
  const out: Evolution[] = [];

  for (const group of groups) {
    const gPlayers = players.filter((p) => (p.group_label ?? "") === group);
    const gMatches = table.filter((m) => (m.group_label ?? "") === group);
    const rounds = [...new Set(gMatches.map((m) => m.round))].sort((a, b) => a - b);
    const rows = new Map(gPlayers.map((p) => [p.id, emptyRow(p)]));
    const series = new Map<number, EvolutionSeries>(gPlayers.map((p) => [p.id, { playerId: p.id, points: [], positions: [] }]));
    const played: ReportMatch[] = [];

    for (const round of rounds) {
      for (const m of gMatches) {
        if (m.round !== round || !isFinished(m)) continue;
        played.push(m);
        for (const [id, gf, ga] of [
          [m.home_player_id!, m.home_goals!, m.away_goals!],
          [m.away_player_id!, m.away_goals!, m.home_goals!],
        ] as const) {
          const r = rows.get(id);
          if (!r) continue;
          r.played++;
          r.goalsFor += gf;
          r.goalsAgainst += ga;
          r.goalDifference += gf - ga;
          if (gf > ga) {
            r.wins++;
            r.points += points.win;
          } else if (gf === ga) {
            r.draws++;
            r.points += points.draw;
          } else r.losses++;
        }
      }
      const ranked = rankStandings([...rows.values()].map((r) => ({ ...r })), played, tiebreakers, points);
      for (const r of ranked) {
        const s = series.get(r.playerId)!;
        s.points.push(r.points);
        s.positions.push(r.position);
      }
    }
    // só rodadas com algum jogo finalizado
    let lastPlayed = -1;
    rounds.forEach((r, i) => {
      if (gMatches.some((m) => m.round === r && isFinished(m))) lastPlayed = i;
    });
    if (lastPlayed < 0) continue;
    out.push({
      group,
      rounds: rounds.slice(0, lastPlayed + 1),
      series: [...series.values()].map((s) => ({
        ...s,
        points: s.points.slice(0, lastPlayed + 1),
        positions: s.positions.slice(0, lastPlayed + 1),
      })),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Mata-mata: caminho de cada jogador e colocações
// ---------------------------------------------------------------------------

export interface KnockoutStep {
  round: number;
  roundName: string;
  thirdPlace: boolean;
  opponentId: number;
  goalsFor: number;
  goalsAgainst: number;
  penaltiesFor: number | null;
  penaltiesAgainst: number | null;
  legs: number;
  /** null = confronto ainda não decidido */
  won: boolean | null;
}

export interface KnockoutPath {
  playerId: number;
  steps: KnockoutStep[];
  /** fase mais avançada alcançada ("Campeão" quando venceu a final) */
  reached: string;
  eliminatedBy: number | null;
  /** para ordenar: quanto maior, mais longe foi */
  depth: number;
}

interface Tie {
  stage: "knockout" | "third_place";
  round: number;
  legs: ReportMatch[];
}

function knockoutTies(matches: readonly ReportMatch[]): Tie[] {
  const map = new Map<string, Tie>();
  for (const m of matches) {
    if (m.stage !== "knockout" && m.stage !== "third_place") continue;
    const key = `${m.stage}:${m.round}:${m.position}`;
    const tie = map.get(key) ?? { stage: m.stage, round: m.round, legs: [] };
    tie.legs.push(m);
    map.set(key, tie);
  }
  return [...map.values()].map((t) => ({ ...t, legs: t.legs.sort((a, b) => a.leg - b.leg) }));
}

function tieStep(tie: Tie, playerId: number, totalRounds: number): KnockoutStep | null {
  const first = tie.legs[0];
  if (first.home_player_id !== playerId && first.away_player_id !== playerId) return null;
  const opponentId = first.home_player_id === playerId ? first.away_player_id : first.home_player_id;
  if (opponentId === null) return null;
  let gf = 0;
  let ga = 0;
  let finishedLegs = 0;
  for (const m of tie.legs) {
    if (!isFinished(m)) continue;
    finishedLegs++;
    const home = m.home_player_id === playerId;
    gf += (home ? m.home_goals : m.away_goals)!;
    ga += (home ? m.away_goals : m.home_goals)!;
  }
  const last = tie.legs[tie.legs.length - 1];
  const lastHome = last.home_player_id === playerId;
  const winner = tie.legs.find((m) => m.winner_player_id !== null)?.winner_player_id ?? null;
  return {
    round: tie.round,
    roundName: tie.stage === "third_place" ? "Disputa de 3º lugar" : knockoutRoundName(tie.round, totalRounds),
    thirdPlace: tie.stage === "third_place",
    opponentId,
    goalsFor: gf,
    goalsAgainst: ga,
    penaltiesFor: lastHome ? last.home_penalties : last.away_penalties,
    penaltiesAgainst: lastHome ? last.away_penalties : last.home_penalties,
    legs: finishedLegs,
    won: winner === null ? null : winner === playerId,
  };
}

/** Caminho de cada jogador no mata-mata (quem eliminou e por quem foi eliminado). */
export function knockoutPaths(matches: readonly ReportMatch[]): KnockoutPath[] {
  const ties = knockoutTies(matches);
  if (!ties.length) return [];
  const totalRounds = lastKnockoutRound(matches) + 1;
  const ids = new Set<number>();
  for (const t of ties) for (const m of t.legs) for (const id of [m.home_player_id, m.away_player_id]) if (id !== null) ids.add(id);

  const order = (s: KnockoutStep) => (s.thirdPlace ? totalRounds - 1.5 : s.round);
  const paths: KnockoutPath[] = [];
  for (const id of ids) {
    const steps = ties
      .map((t) => tieStep(t, id, totalRounds))
      .filter((s): s is KnockoutStep => s !== null)
      .sort((a, b) => order(a) - order(b));
    const main = steps.filter((s) => !s.thirdPlace);
    const lost = main.find((s) => s.won === false);
    const lastMain = main[main.length - 1];
    const champion = lastMain && lastMain.round === totalRounds - 1 && lastMain.won === true;
    const third = steps.find((s) => s.thirdPlace);
    let reached = lastMain?.roundName ?? "";
    if (champion) reached = "Campeão";
    else if (third?.won === true) reached = "3º lugar";
    else if (third?.won === false) reached = "4º lugar";
    paths.push({
      playerId: id,
      steps,
      reached,
      eliminatedBy: lost?.opponentId ?? null,
      depth: (lastMain?.round ?? -1) + (champion ? 1 : 0) + (lastMain?.won === null ? 0.5 : 0) + (third?.won ? 0.25 : 0),
    });
  }
  return paths.sort((a, b) => b.depth - a.depth);
}

export interface Placement {
  position: number;
  label: string;
}

/**
 * Colocação final de cada jogador.
 * Pontos corridos: posição na tabela. Mata-mata: campeão, vice, 3º/4º (ou
 * semifinalistas empatados), depois a fase de eliminação. Nos grupos, quem não
 * passou fica depois de todos os classificados.
 */
export function placements(
  format: Format,
  matches: readonly ReportMatch[],
  ranking: Record<string, RankedRow[]>,
): Map<number, Placement> {
  const out = new Map<number, Placement>();
  if (format === "league_single" || format === "league_double") {
    for (const r of ranking[""] ?? []) out.set(r.playerId, { position: r.position, label: `${r.position}º` });
    return out;
  }

  const paths = knockoutPaths(matches);
  const totalRounds = lastKnockoutRound(matches) + 1;
  for (const p of paths) {
    const main = p.steps.filter((s) => !s.thirdPlace);
    const last = main[main.length - 1];
    if (!last) continue;
    const third = p.steps.find((s) => s.thirdPlace);
    let position: number;
    let label: string;
    if (last.round === totalRounds - 1 && last.won !== null) {
      position = last.won ? 1 : 2;
      label = last.won ? "Campeão" : "Vice";
    } else if (third && third.won !== null) {
      position = third.won ? 3 : 4;
      label = third.won ? "3º lugar" : "4º lugar";
    } else if (last.won === false) {
      // eliminado na rodada r: restavam 2^(T-r) jogadores, os eliminados dividem a posição 2^(T-r-1)+1
      position = 2 ** (totalRounds - last.round - 1) + 1;
      label = last.roundName;
    } else {
      position = 1;
      label = `${last.roundName} (em disputa)`;
    }
    out.set(p.playerId, { position, label });
  }

  if (format === "groups_knockout") {
    const koCount = out.size;
    const rest = Object.values(ranking)
      .flat()
      .filter((r) => !out.has(r.playerId))
      .sort((a, b) => a.position - b.position || b.points - a.points || b.goalDifference - a.goalDifference);
    rest.forEach((r, i) => out.set(r.playerId, { position: koCount + i + 1, label: "Fase de grupos" }));
  }
  return out;
}
