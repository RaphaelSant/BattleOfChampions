import {
  championsGallery,
  type HistoryMatch,
  rankingRows,
  rivalry,
  playerProfile,
  type RosterHistory,
  summarizeTournaments,
} from "../reports/career";
import {
  evolution,
  form,
  headToHead,
  highlights,
  knockoutPaths,
  placements,
  type ReportMatch,
  streaks,
} from "../reports/tournament";
import { computeStandings } from "../standings";

let nextId = 1;
const m = (
  h: number,
  a: number,
  hg: number | null,
  ag: number | null,
  extra: Partial<ReportMatch> = {},
): ReportMatch => ({
  id: nextId++,
  stage: "league",
  group_label: null,
  round: 0,
  position: 0,
  leg: 1,
  home_player_id: h,
  away_player_id: a,
  home_goals: hg,
  away_goals: ag,
  home_penalties: null,
  away_penalties: null,
  status: hg === null ? "scheduled" : "finished",
  winner_player_id: null,
  played_at: null,
  ...extra,
});

const players = [
  { id: 1, name: "Ana", group_label: null },
  { id: 2, name: "Bia", group_label: null },
  { id: 3, name: "Caio", group_label: null },
];

// Liga: Ana vence tudo; Bia x Caio empatam
const league = [
  m(1, 2, 2, 0, { round: 0 }),
  m(3, 1, 1, 4, { round: 1 }),
  m(2, 3, 1, 1, { round: 2 }),
  m(2, 1, 0, 1, { round: 3 }),
];

describe("relatório do torneio", () => {
  it("forma e sequências seguem a ordem das rodadas", () => {
    expect(form(league, 1)).toEqual(["W", "W", "W"]);
    expect(form(league, 2)).toEqual(["L", "D", "L"]);
    expect(streaks([{ outcome: "W" }, { outcome: "D" }, { outcome: "W" }, { outcome: "L" }, { outcome: "W" }])).toEqual({
      bestWin: 1,
      bestUnbeaten: 3,
      currentWin: 1,
      currentUnbeaten: 1,
    });
  });

  it("destaques: maior goleada, jogo com mais gols, ataque, defesa e sequência", () => {
    const h = highlights(league);
    expect(h.games).toBe(4);
    expect(h.totalGoals).toBe(10);
    expect(h.avgGoals).toBe(2.5);
    expect(h.draws).toBe(1);
    expect(h.biggestWin?.margin).toBe(3);
    expect(h.biggestWin?.winnerId).toBe(1);
    expect(h.highestScoring?.goals).toBe(5);
    expect(h.bestAttack).toEqual({ playerId: 1, goals: 7, games: 3 });
    expect(h.bestDefense?.playerId).toBe(1);
    expect(h.winStreak).toEqual({ playerId: 1, length: 3 });
  });

  it("confronto direto do ponto de vista de A", () => {
    const h = headToHead(league, 1, 2);
    expect(h.winsA).toBe(2);
    expect(h.winsB).toBe(0);
    expect(h.goalsA).toBe(3);
    expect(h.goalsB).toBe(0);
  });

  it("evolução: pontos acumulados e posição com desempate por rodada", () => {
    const [ev] = evolution(league, players, ["wins", "goal_difference"], { win: 3, draw: 1 });
    expect(ev.rounds).toEqual([0, 1, 2, 3]);
    const ana = ev.series.find((s) => s.playerId === 1)!;
    const bia = ev.series.find((s) => s.playerId === 2)!;
    const caio = ev.series.find((s) => s.playerId === 3)!;
    expect(ana.points).toEqual([3, 6, 6, 9]);
    expect(ana.positions).toEqual([1, 1, 1, 1]);
    // rodada 0: Caio (0 jogos) à frente de Bia (perdeu de 2) pelo saldo
    expect(caio.positions[0]).toBe(2);
    expect(bia.positions[0]).toBe(3);
    // rodada 2: ambos com 1 ponto; Bia saldo -2 x Caio -3
    expect(bia.points[2]).toBe(1);
    expect(bia.positions[2]).toBe(2);
  });

  it("ignora rodadas sem nenhum jogo finalizado", () => {
    const partial = [...league.slice(0, 2), m(2, 3, null, null, { round: 2 })];
    const [ev] = evolution(partial, players, [], { win: 3, draw: 1 });
    expect(ev.rounds).toEqual([0, 1]);
  });
});

describe("mata-mata", () => {
  // semis em ida e volta, final única e disputa de 3º lugar
  const ko = [
    m(1, 4, 2, 0, { stage: "knockout", round: 0, position: 0, leg: 1, winner_player_id: 1 }),
    m(4, 1, 1, 1, { stage: "knockout", round: 0, position: 0, leg: 2, winner_player_id: 1 }),
    m(2, 3, 1, 0, { stage: "knockout", round: 0, position: 1, leg: 1, winner_player_id: 3 }),
    m(3, 2, 1, 0, { stage: "knockout", round: 0, position: 1, leg: 2, home_penalties: 4, away_penalties: 3, winner_player_id: 3 }),
    m(1, 3, 0, 0, { stage: "knockout", round: 1, position: 0, home_penalties: 5, away_penalties: 4, winner_player_id: 1 }),
    m(4, 2, 2, 3, { stage: "third_place", round: 1, position: 0, winner_player_id: 2 }),
  ];

  it("monta o caminho com agregado e pênaltis", () => {
    const paths = knockoutPaths(ko);
    expect(paths[0].playerId).toBe(1);
    expect(paths[0].reached).toBe("Campeão");
    const caio = paths.find((p) => p.playerId === 3)!;
    expect(caio.eliminatedBy).toBe(1);
    expect(caio.steps[0]).toMatchObject({ roundName: "Semifinal", goalsFor: 1, goalsAgainst: 1, penaltiesFor: 4, penaltiesAgainst: 3, legs: 2, won: true });
    expect(caio.steps[1]).toMatchObject({ roundName: "Final", won: false, penaltiesFor: 4, penaltiesAgainst: 5 });
    const bia = paths.find((p) => p.playerId === 2)!;
    expect(bia.reached).toBe("3º lugar");
  });

  it("colocações: campeão, vice, 3º e 4º", () => {
    const p = placements("knockout", ko, {});
    expect(p.get(1)).toEqual({ position: 1, label: "Campeão" });
    expect(p.get(3)).toEqual({ position: 2, label: "Vice" });
    expect(p.get(2)).toEqual({ position: 3, label: "3º lugar" });
    expect(p.get(4)).toEqual({ position: 4, label: "4º lugar" });
  });

  it("sem disputa de 3º lugar, semifinalistas dividem a 3ª posição", () => {
    const p = placements("knockout", ko.slice(0, 5), {});
    expect(p.get(2)).toEqual({ position: 3, label: "Semifinal" });
    expect(p.get(4)).toEqual({ position: 3, label: "Semifinal" });
  });

  it("pontos corridos usam a posição da tabela", () => {
    const ranking = computeStandings(
      players.map((p) => ({ ...p, nickname: null, team_name: null })),
      league,
      [],
      { win: 3, draw: 1 },
    );
    const p = placements("league_single", league, ranking);
    expect(p.get(1)?.position).toBe(1);
    expect(p.get(1)?.label).toBe("1º");
  });
});

describe("carreira do elenco", () => {
  const names = new Map([
    [1, "Ana"],
    [2, "Bia"],
    [3, "Caio"],
  ]);
  const t = (id: number, format: string, finishedAt: string | null, champion: number | null) => ({
    id,
    name: `T${id}`,
    format,
    status: finishedAt ? "finished" : "active",
    settings: {},
    champion_player_id: champion,
    started_at: finishedAt,
    finished_at: finishedAt,
    created_at: "2024-01-01T00:00:00Z",
  });
  const withT = (tid: number, ms: ReportMatch[]): HistoryMatch[] => ms.map((x) => ({ ...x, tournament_id: tid }));
  const history: RosterHistory = {
    tournaments: [t(1, "league_single", "2025-03-01T00:00:00Z", 1), t(2, "league_single", "2026-06-01T00:00:00Z", 2)],
    participants: [1, 2].flatMap((tid) => [1, 2, 3].map((pid) => ({ tournament_id: tid, player_id: pid, group_label: null }))),
    matches: [
      ...withT(1, league),
      ...withT(2, [m(2, 1, 3, 0, { round: 0 }), m(2, 3, 2, 0, { round: 1 }), m(3, 1, 0, 0, { round: 2 })]),
    ],
  };
  const summaries = summarizeTournaments(history, names);

  it("ranking soma todos os torneios e respeita o filtro de período", () => {
    const all = rankingRows(summaries, { period: "all", format: "all" });
    const ana = all.find((r) => r.playerId === 1)!;
    expect(ana).toMatchObject({ tournaments: 2, titles: 1, played: 5, wins: 3, draws: 1, losses: 1, goalsFor: 7, goalsAgainst: 4 });
    expect(Math.round(ana.winRate)).toBe(67); // (3*3+1)/(5*3)

    const year = rankingRows(summaries, { period: "year", format: "all" }, new Date("2026-11-27T00:00:00Z"));
    expect(year.find((r) => r.playerId === 1)!.tournaments).toBe(1);
    expect(year.find((r) => r.playerId === 2)!.titles).toBe(1);

    const knockoutOnly = rankingRows(summaries, { period: "all", format: "knockout" });
    expect(knockoutOnly).toEqual([]);
  });

  it("perfil: linhas por torneio, recordes e adversários", () => {
    const p = playerProfile(summaries, 1);
    expect(p.lines.map((l) => l.tournament.id)).toEqual([2, 1]);
    expect(p.lines[1].placement?.position).toBe(1);
    expect(p.biggestWin?.goalsFor).toBe(4);
    expect(p.biggestLoss?.goalsAgainst).toBe(3);
    expect(p.mostBeaten?.opponentId).toBe(2);
    expect(p.nemesis?.opponentId).toBe(2);
    expect(p.streaks.bestWin).toBe(3);
  });

  it("rivalidade agrupa por torneio e conta quem terminou à frente", () => {
    const r = rivalry(summaries, 1, 2);
    expect(r.winsA).toBe(2);
    expect(r.winsB).toBe(1);
    expect(r.byTournament.map((b) => b.tournament.id)).toEqual([2, 1]);
    expect(r.aheadA + r.aheadB).toBe(2);
  });

  it("galeria lista campeão e vice, do mais recente ao mais antigo", () => {
    const g = championsGallery(summaries);
    expect(g.map((x) => x.tournament.id)).toEqual([2, 1]);
    expect(g[1].championId).toBe(1);
    expect(g[1].viceId).not.toBeNull();
    expect(g[1].goals).toBe(10);
  });
});
