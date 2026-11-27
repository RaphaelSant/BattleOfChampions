import { type Format, type MatchDraft, type Rng, shuffle, type TournamentSettings } from "../domain";
import { drawGroups, groupStageMatches, validateGroupsSetup } from "./groups";
import { knockoutBracket } from "./knockout";
import { roundRobin } from "./roundRobin";

export interface InitialDraw {
  matches: MatchDraft[];
  /** grupo de cada jogador (formato com grupos) */
  groups: Record<number, string | null>;
  /** cabeça de chave (mata-mata) */
  seeds: Record<number, number | null>;
}

/**
 * Sorteia e monta os jogos iniciais de acordo com o formato.
 * `fixedGroups` permite que o organizador defina os grupos manualmente.
 */
export function buildInitialDraw(
  format: Format,
  settings: TournamentSettings,
  playerIds: readonly number[],
  opts: { rng?: Rng; fixedGroups?: Record<string, number[]> } = {},
): InitialDraw {
  const groups: Record<number, string | null> = {};
  const seeds: Record<number, number | null> = {};
  playerIds.forEach((id) => {
    groups[id] = null;
    seeds[id] = null;
  });

  switch (format) {
    case "league_single":
    case "league_double":
      return {
        matches: roundRobin(playerIds, { double: format === "league_double", shuffle: true, rng: opts.rng }),
        groups,
        seeds,
      };
    case "knockout": {
      const order = shuffle(playerIds, opts.rng);
      order.forEach((id, i) => (seeds[id] = i + 1));
      return {
        matches: knockoutBracket(order, { legs: settings.knockout_legs, thirdPlace: settings.third_place }),
        groups,
        seeds,
      };
    }
    case "groups_knockout": {
      const g = opts.fixedGroups ?? drawGroups(playerIds, settings.groups_count, { rng: opts.rng });
      for (const [label, ids] of Object.entries(g)) for (const id of ids) groups[id] = label;
      return { matches: groupStageMatches(g), groups, seeds };
    }
  }
}

/** Agrupa jogos por rodada para exibição. */
export function groupByRound<T extends { round: number }>(matches: readonly T[]): [number, T[]][] {
  const map = new Map<number, T[]>();
  for (const m of matches) {
    const list = map.get(m.round) ?? [];
    list.push(m);
    map.set(m.round, list);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

/** Confere se dá para iniciar o torneio com essa quantidade de jogadores. */
export function validateStart(
  format: Format,
  settings: TournamentSettings,
  playerCount: number,
): { ok: boolean; message?: string } {
  if (playerCount < 2) return { ok: false, message: "Selecione pelo menos 2 jogadores." };
  if (playerCount > 64) return { ok: false, message: "No máximo 64 jogadores por torneio." };
  if (format === "groups_knockout") return validateGroupsSetup(playerCount, settings.groups_count, settings.qualifiers_per_group);
  return { ok: true };
}
