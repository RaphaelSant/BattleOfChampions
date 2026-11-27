import type { Match, StandingRow, Tiebreaker } from "./domain";

export interface RankedRow {
  playerId: number;
  name: string;
  nickname: string | null;
  teamName: string | null;
  groupLabel: string | null;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  position: number;
}

export const toRankedRow = (r: StandingRow): Omit<RankedRow, "position"> => ({
  playerId: r.player_id ?? 0,
  name: r.name ?? "",
  nickname: r.nickname,
  teamName: r.team_name,
  groupLabel: r.group_label,
  played: r.played ?? 0,
  wins: r.wins ?? 0,
  draws: r.draws ?? 0,
  losses: r.losses ?? 0,
  goalsFor: r.goals_for ?? 0,
  goalsAgainst: r.goals_against ?? 0,
  goalDifference: r.goal_difference ?? 0,
  points: r.points ?? 0,
});

type MatchLike = Pick<
  Match,
  "home_player_id" | "away_player_id" | "home_goals" | "away_goals" | "status" | "stage" | "group_label"
>;

/** Pontos de `a` nos jogos contra `b` (confronto direto). */
function headToHead(a: number, b: number, matches: readonly MatchLike[], pointsWin: number, pointsDraw: number) {
  let pa = 0;
  let pb = 0;
  for (const m of matches) {
    if (m.status !== "finished" || (m.stage !== "league" && m.stage !== "group")) continue;
    const isAB = m.home_player_id === a && m.away_player_id === b;
    const isBA = m.home_player_id === b && m.away_player_id === a;
    if (!isAB && !isBA) continue;
    const ga = isAB ? m.home_goals! : m.away_goals!;
    const gb = isAB ? m.away_goals! : m.home_goals!;
    if (ga > gb) pa += pointsWin;
    else if (gb > ga) pb += pointsWin;
    else {
      pa += pointsDraw;
      pb += pointsDraw;
    }
  }
  return pa - pb;
}

/**
 * Ordena a classificação: pontos e depois os critérios de desempate na ordem
 * configurada. Persistindo o empate, ordem alfabética.
 */
export function rankStandings(
  rows: readonly Omit<RankedRow, "position">[],
  matches: readonly MatchLike[],
  tiebreakers: readonly Tiebreaker[],
  points: { win: number; draw: number } = { win: 3, draw: 1 },
): RankedRow[] {
  const compare = (x: Omit<RankedRow, "position">, y: Omit<RankedRow, "position">) => {
    if (y.points !== x.points) return y.points - x.points;
    for (const tb of tiebreakers) {
      let diff = 0;
      if (tb === "wins") diff = y.wins - x.wins;
      else if (tb === "goal_difference") diff = y.goalDifference - x.goalDifference;
      else if (tb === "goals_for") diff = y.goalsFor - x.goalsFor;
      else if (tb === "head_to_head") diff = headToHead(y.playerId, x.playerId, matches, points.win, points.draw);
      if (diff !== 0) return diff;
    }
    return x.name.localeCompare(y.name, "pt-BR");
  };

  return [...rows].sort(compare).map((r, i) => ({ ...r, position: i + 1 }));
}

/** Agrupa por grupo (null = tabela única) já ordenado. */
export function rankByGroup(
  rows: readonly StandingRow[],
  matches: readonly MatchLike[],
  tiebreakers: readonly Tiebreaker[],
  points: { win: number; draw: number },
): Record<string, RankedRow[]> {
  const byGroup: Record<string, Omit<RankedRow, "position">[]> = {};
  for (const r of rows) {
    const key = r.group_label ?? "";
    (byGroup[key] ??= []).push(toRankedRow(r));
  }
  const out: Record<string, RankedRow[]> = {};
  for (const key of Object.keys(byGroup).sort()) {
    const groupMatches = key ? matches.filter((m) => m.group_label === key) : matches;
    out[key] = rankStandings(byGroup[key], groupMatches, tiebreakers, points);
  }
  return out;
}

/**
 * Calcula a classificação direto dos jogos (usado na página pública, que não
 * acessa a view tournament_standings).
 */
export function computeStandings(
  players: readonly { id: number; name: string; nickname: string | null; team_name: string | null; group_label: string | null }[],
  matches: readonly MatchLike[],
  tiebreakers: readonly Tiebreaker[],
  points: { win: number; draw: number },
): Record<string, RankedRow[]> {
  const rows = new Map<number, Omit<RankedRow, "position">>();
  for (const p of players) {
    rows.set(p.id, {
      playerId: p.id,
      name: p.name,
      nickname: p.nickname,
      teamName: p.team_name,
      groupLabel: p.group_label,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  }
  for (const m of matches) {
    if (m.status !== "finished" || (m.stage !== "league" && m.stage !== "group")) continue;
    const sides: [number | null, number, number][] = [
      [m.home_player_id, m.home_goals ?? 0, m.away_goals ?? 0],
      [m.away_player_id, m.away_goals ?? 0, m.home_goals ?? 0],
    ];
    for (const [id, gf, ga] of sides) {
      const r = id !== null ? rows.get(id) : undefined;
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
  const byGroup: Record<string, Omit<RankedRow, "position">[]> = {};
  for (const r of rows.values()) (byGroup[r.groupLabel ?? ""] ??= []).push(r);
  const out: Record<string, RankedRow[]> = {};
  for (const key of Object.keys(byGroup).sort()) {
    const groupMatches = key ? matches.filter((m) => m.group_label === key) : matches;
    out[key] = rankStandings(byGroup[key], groupMatches, tiebreakers, points);
  }
  return out;
}
