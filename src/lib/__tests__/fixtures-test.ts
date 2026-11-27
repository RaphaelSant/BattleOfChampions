import { shuffle } from "../domain";
import { drawGroups, groupStageMatches, knockoutFromGroups, validateGroupsSetup } from "../fixtures/groups";
import { canHaveThirdPlace, knockoutBracket, seedOrder } from "../fixtures/knockout";
import { roundRobin } from "../fixtures/roundRobin";

const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** rng determinístico para os testes */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe("shuffle", () => {
  it("não altera o array original e mantém os elementos", () => {
    const src = ids(10);
    const out = shuffle(src, seeded(42));
    expect(src).toEqual(ids(10));
    expect([...out].sort((a, b) => a - b)).toEqual(src);
  });
});

describe("roundRobin", () => {
  it.each([2, 3, 4, 5, 6, 7, 8, 11])("com %i jogadores todos se enfrentam exatamente uma vez", (n) => {
    const matches = roundRobin(ids(n));
    const pairs = matches.map((m) => pairKey(m.home_player_id!, m.away_player_id!));
    expect(new Set(pairs).size).toBe(pairs.length);
    expect(pairs.length).toBe((n * (n - 1)) / 2);
  });

  it("ninguém joga duas vezes na mesma rodada", () => {
    const matches = roundRobin(ids(7), { shuffle: true, rng: seeded(7) });
    const byRound = new Map<number, number[]>();
    for (const m of matches) {
      const list = byRound.get(m.round) ?? [];
      list.push(m.home_player_id!, m.away_player_id!);
      byRound.set(m.round, list);
    }
    for (const list of byRound.values()) expect(new Set(list).size).toBe(list.length);
    // 7 jogadores => 7 rodadas, cada um folga uma vez
    expect(byRound.size).toBe(7);
  });

  it("returno espelha o turno com mando invertido", () => {
    const n = 6;
    const matches = roundRobin(ids(n), { double: true });
    expect(matches.length).toBe(n * (n - 1));
    const first = matches.filter((m) => m.round < n - 1);
    const second = matches.filter((m) => m.round >= n - 1);
    for (const m of first) {
      expect(
        second.some(
          (s) => s.round === m.round + n - 1 && s.home_player_id === m.away_player_id && s.away_player_id === m.home_player_id,
        ),
      ).toBe(true);
    }
  });

  it("equilibra jogos em casa e fora", () => {
    const n = 8;
    const homes = new Map<number, number>();
    for (const m of roundRobin(ids(n))) homes.set(m.home_player_id!, (homes.get(m.home_player_id!) ?? 0) + 1);
    for (const count of homes.values()) {
      expect(count).toBeGreaterThanOrEqual(3);
      expect(count).toBeLessThanOrEqual(4);
    }
  });

  it("menos de 2 jogadores não gera jogos", () => {
    expect(roundRobin([1])).toEqual([]);
  });
});

describe("knockoutBracket", () => {
  it("ordem de cabeças de chave", () => {
    expect(seedOrder(4)).toEqual([1, 4, 2, 3]);
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });

  it("8 jogadores: 4 + 2 + 1 jogos", () => {
    const m = knockoutBracket(ids(8));
    expect(m.filter((x) => x.round === 0)).toHaveLength(4);
    expect(m.filter((x) => x.round === 1)).toHaveLength(2);
    expect(m.filter((x) => x.round === 2)).toHaveLength(1);
    expect(m.find((x) => x.round === 0 && x.position === 0)).toMatchObject({ home_player_id: 1, away_player_id: 8 });
  });

  it("byes: os melhores cabeças de chave avançam direto", () => {
    const m = knockoutBracket(ids(6));
    const first = m.filter((x) => x.round === 0);
    expect(first).toHaveLength(2); // 3x6 e 4x5... (1 e 2 folgam)
    const semis = m.filter((x) => x.round === 1);
    const preFilled = semis.flatMap((s) => [s.home_player_id, s.away_player_id]).filter((x) => x !== null);
    expect(preFilled.sort()).toEqual([1, 2]);
  });

  it("ida e volta: duas pernas por confronto, final em jogo único", () => {
    const m = knockoutBracket(ids(4), { legs: 2, thirdPlace: true });
    expect(m.filter((x) => x.round === 0)).toHaveLength(4);
    expect(m.filter((x) => x.stage === "knockout" && x.round === 1)).toHaveLength(1);
    expect(m.filter((x) => x.stage === "third_place")).toHaveLength(1);
    const ida = m.find((x) => x.round === 0 && x.position === 0 && x.leg === 1)!;
    const volta = m.find((x) => x.round === 0 && x.position === 0 && x.leg === 2)!;
    expect(volta.home_player_id).toBe(ida.away_player_id);
  });

  it("3º lugar só quando as duas semifinais existem", () => {
    expect(canHaveThirdPlace(3)).toBe(false);
    expect(canHaveThirdPlace(4)).toBe(true);
    expect(canHaveThirdPlace(5)).toBe(true);
    expect(knockoutBracket(ids(3), { thirdPlace: true }).some((x) => x.stage === "third_place")).toBe(false);
  });
});

describe("grupos", () => {
  it("distribui equilibrado", () => {
    const g = drawGroups(ids(10), 3, { rng: seeded(3) });
    const sizes = Object.values(g).map((x) => x.length).sort();
    expect(sizes).toEqual([3, 3, 4]);
    expect(Object.values(g).flat().sort((a, b) => a - b)).toEqual(ids(10));
  });

  it("jogos só dentro do grupo", () => {
    const groups = { A: [1, 2, 3, 4], B: [5, 6, 7, 8] };
    const m = groupStageMatches(groups);
    expect(m).toHaveLength(12);
    for (const x of m) {
      const g = groups[x.group_label as "A" | "B"];
      expect(g).toContain(x.home_player_id);
      expect(g).toContain(x.away_player_id);
    }
  });

  it("validação", () => {
    expect(validateGroupsSetup(8, 2, 2).ok).toBe(true);
    expect(validateGroupsSetup(3, 2, 1).ok).toBe(false);
    expect(validateGroupsSetup(8, 2, 5).ok).toBe(false);
  });

  it("cruzamento 1º A x 2º B e evita mesmo grupo", () => {
    const m = knockoutFromGroups({ A: [1, 2], B: [3, 4] }, 2);
    const first = m.filter((x) => x.round === 0);
    expect(first).toHaveLength(2);
    const pairs = first.map((x) => pairKey(x.home_player_id!, x.away_player_id!)).sort();
    expect(pairs).toEqual(["1-4", "2-3"]);

    const m3 = knockoutFromGroups({ A: [1, 2], B: [3, 4], C: [5, 6], D: [7, 8] }, 2);
    const group = (id: number) => Math.ceil(id / 2);
    for (const x of m3.filter((y) => y.round === 0)) {
      expect(group(x.home_player_id!)).not.toBe(group(x.away_player_id!));
    }
  });
});
