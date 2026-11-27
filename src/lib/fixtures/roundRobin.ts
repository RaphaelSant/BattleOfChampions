import { MatchDraft, Rng, shuffle } from "../domain";

export interface RoundRobinOptions {
  /** true = turno e returno (o returno espelha o turno com mando invertido). */
  double?: boolean;
  /** Embaralha a ordem dos jogadores antes de gerar (sorteio). */
  shuffle?: boolean;
  rng?: Rng;
  stage?: "league" | "group";
  groupLabel?: string | null;
}

/**
 * Tabela de todos contra todos pelo método do círculo.
 * Com número ímpar de jogadores, um deles folga em cada rodada.
 * O mando alterna entre as rodadas para equilibrar jogos em casa e fora.
 */
export function roundRobin(playerIds: readonly number[], opts: RoundRobinOptions = {}): MatchDraft[] {
  const stage = opts.stage ?? "league";
  const group = opts.groupLabel ?? null;
  const base = opts.shuffle ? shuffle(playerIds, opts.rng) : [...playerIds];
  if (base.length < 2) return [];

  const list: (number | null)[] = base.length % 2 === 0 ? base : [...base, null];
  const n = list.length;
  const roundsPerTurn = n - 1;
  const firstTurn: MatchDraft[] = [];

  let current = list;
  for (let round = 0; round < roundsPerTurn; round++) {
    let position = 0;
    for (let i = 0; i < n / 2; i++) {
      const a = current[i];
      const b = current[n - 1 - i];
      if (a === null || b === null) continue; // folga
      // fixo alterna a cada rodada; demais pares de índice ímpar invertem.
      // Resultado: diferença máxima de 1 jogo em casa entre os jogadores.
      const swap = i === 0 ? round % 2 === 1 : i % 2 === 1;
      firstTurn.push({
        stage,
        group_label: group,
        round,
        position: position++,
        leg: 1,
        home_player_id: swap ? b : a,
        away_player_id: swap ? a : b,
      });
    }
    // fixa o primeiro e gira os demais
    current = [current[0], current[n - 1], ...current.slice(1, n - 1)];
  }

  if (!opts.double) return firstTurn;

  const secondTurn = firstTurn.map((m) => ({
    ...m,
    round: m.round + roundsPerTurn,
    home_player_id: m.away_player_id,
    away_player_id: m.home_player_id,
  }));
  return [...firstTurn, ...secondTurn];
}
