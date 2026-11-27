import { MatchDraft } from "../domain";

export interface KnockoutOptions {
  /** 1 = jogo único, 2 = ida e volta. A final é sempre jogo único. */
  legs?: 1 | 2;
  thirdPlace?: boolean;
}

export const nextPowerOfTwo = (n: number) => {
  let p = 1;
  while (p < n) p *= 2;
  return p;
};

/** Ordem padrão de cabeças de chave: 4 → [1, 4, 2, 3]; 8 → [1, 8, 4, 5, 2, 7, 3, 6]. */
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const len = order.length * 2;
    order = order.flatMap((s) => [s, len + 1 - s]);
  }
  return order;
}

/** A disputa de 3º lugar só existe quando as duas semifinais têm jogo de verdade. */
export function canHaveThirdPlace(playerCount: number): boolean {
  const size = nextPowerOfTwo(playerCount);
  return size >= 8 || playerCount === 4;
}

export function knockoutRounds(playerCount: number): number {
  return Math.log2(nextPowerOfTwo(Math.max(playerCount, 2)));
}

/**
 * Gera o chaveamento completo. `seeds` vem em ordem de força (o 1º é o
 * cabeça de chave nº 1). Quem não tem adversário na 1ª rodada (bye) já
 * entra direto na rodada seguinte.
 *
 * Convenção (igual ao trigger do banco): o vencedor de (round, position)
 * vai para (round + 1, position / 2), lado mandante se position for par.
 */
export function knockoutBracket(seeds: readonly number[], opts: KnockoutOptions = {}): MatchDraft[] {
  if (seeds.length < 2) return [];
  const legs = opts.legs ?? 1;
  const size = nextPowerOfTwo(seeds.length);
  const rounds = Math.log2(size);
  const order = seedOrder(size);
  const seedAt = (slot: number): number | null => seeds[order[slot] - 1] ?? null;

  // jogos vazios de todas as rodadas
  const ties = new Map<string, { home: number | null; away: number | null }>();
  for (let r = 0; r < rounds; r++) {
    const count = size / 2 ** (r + 1);
    for (let p = 0; p < count; p++) ties.set(`${r}:${p}`, { home: null, away: null });
  }

  const skipped = new Set<string>();
  for (let p = 0; p < size / 2; p++) {
    const home = seedAt(2 * p);
    const away = seedAt(2 * p + 1);
    if (home !== null && away !== null) {
      ties.set(`0:${p}`, { home, away });
    } else {
      // bye: avança direto
      skipped.add(`0:${p}`);
      const winner = home ?? away;
      if (rounds > 1) {
        const next = ties.get(`1:${Math.floor(p / 2)}`)!;
        if (p % 2 === 0) next.home = winner;
        else next.away = winner;
      }
    }
  }

  const out: MatchDraft[] = [];
  for (let r = 0; r < rounds; r++) {
    const isFinal = r === rounds - 1;
    const count = size / 2 ** (r + 1);
    for (let p = 0; p < count; p++) {
      const key = `${r}:${p}`;
      if (skipped.has(key)) continue;
      const tie = ties.get(key)!;
      out.push({
        stage: "knockout",
        group_label: null,
        round: r,
        position: p,
        leg: 1,
        home_player_id: tie.home,
        away_player_id: tie.away,
      });
      if (legs === 2 && !isFinal) {
        out.push({
          stage: "knockout",
          group_label: null,
          round: r,
          position: p,
          leg: 2,
          home_player_id: tie.away,
          away_player_id: tie.home,
        });
      }
    }
  }

  if (opts.thirdPlace && canHaveThirdPlace(seeds.length)) {
    out.push({
      stage: "third_place",
      group_label: null,
      round: rounds - 1,
      position: 0,
      leg: 1,
      home_player_id: null,
      away_player_id: null,
    });
  }

  return out;
}
