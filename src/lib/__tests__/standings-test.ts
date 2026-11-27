import { rankStandings, RankedRow } from "../standings";

const row = (playerId: number, name: string, p: Partial<RankedRow>): Omit<RankedRow, "position"> => ({
  playerId,
  name,
  nickname: null,
  teamName: null,
  groupLabel: null,
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  goalDifference: 0,
  points: 0,
  ...p,
});

const match = (h: number, a: number, hg: number, ag: number) => ({
  home_player_id: h,
  away_player_id: a,
  home_goals: hg,
  away_goals: ag,
  status: "finished",
  stage: "league",
  group_label: null,
});

describe("rankStandings", () => {
  it("ordena por pontos e depois pelos critérios configurados", () => {
    const rows = [
      row(1, "Ana", { points: 6, wins: 2, goalDifference: 1 }),
      row(2, "Bia", { points: 6, wins: 2, goalDifference: 4 }),
      row(3, "Caio", { points: 9, wins: 3 }),
    ];
    const ranked = rankStandings(rows, [], ["wins", "goal_difference"]);
    expect(ranked.map((r) => r.playerId)).toEqual([3, 2, 1]);
    expect(ranked[0].position).toBe(1);
  });

  it("confronto direto decide empate total", () => {
    const rows = [row(1, "Ana", { points: 3 }), row(2, "Bia", { points: 3 })];
    const ranked = rankStandings(rows, [match(1, 2, 0, 1)], ["head_to_head"]);
    expect(ranked.map((r) => r.playerId)).toEqual([2, 1]);
  });

  it("sem critério que desempate, ordem alfabética", () => {
    const rows = [row(1, "Zeca", { points: 1 }), row(2, "Ana", { points: 1 })];
    expect(rankStandings(rows, [], ["wins"]).map((r) => r.name)).toEqual(["Ana", "Zeca"]);
  });
});
