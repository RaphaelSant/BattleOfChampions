import { groupLabel, MatchDraft, Rng, shuffle } from "../domain";
import { knockoutBracket, KnockoutOptions } from "./knockout";
import { roundRobin } from "./roundRobin";

/** Distribui os jogadores em grupos o mais equilibrados possível. */
export function drawGroups(
  playerIds: readonly number[],
  groupsCount: number,
  opts: { shuffle?: boolean; rng?: Rng } = {},
): Record<string, number[]> {
  const ids = opts.shuffle === false ? [...playerIds] : shuffle(playerIds, opts.rng);
  const groups: Record<string, number[]> = {};
  for (let g = 0; g < groupsCount; g++) groups[groupLabel(g)] = [];
  ids.forEach((id, i) => groups[groupLabel(i % groupsCount)].push(id));
  return groups;
}

/** Jogos da fase de grupos (todos contra todos, só ida, dentro de cada grupo). */
export function groupStageMatches(groups: Record<string, readonly number[]>): MatchDraft[] {
  return Object.entries(groups).flatMap(([label, ids]) =>
    roundRobin(ids, { stage: "group", groupLabel: label }),
  );
}

export interface GroupsValidation {
  ok: boolean;
  message?: string;
}

export function validateGroupsSetup(
  playerCount: number,
  groupsCount: number,
  qualifiersPerGroup: number,
): GroupsValidation {
  if (groupsCount < 2) return { ok: false, message: "Use pelo menos 2 grupos." };
  if (groupsCount > 8) return { ok: false, message: "No máximo 8 grupos." };
  const minPerGroup = Math.floor(playerCount / groupsCount);
  if (minPerGroup < 2) return { ok: false, message: "Cada grupo precisa de pelo menos 2 jogadores." };
  if (qualifiersPerGroup < 1 || qualifiersPerGroup > minPerGroup)
    return { ok: false, message: `Classificados por grupo deve ficar entre 1 e ${minPerGroup}.` };
  if (groupsCount * qualifiersPerGroup < 2)
    return { ok: false, message: "O mata-mata precisa de pelo menos 2 classificados." };
  return { ok: true };
}

/**
 * Monta o mata-mata a partir da classificação final dos grupos.
 * `ranking` traz, para cada grupo, os jogadores já ordenados.
 * Os primeiros colocados viram os melhores cabeças de chave e o
 * cruzamento evita, sempre que possível, jogadores do mesmo grupo na 1ª rodada.
 */
export function knockoutFromGroups(
  ranking: Record<string, readonly number[]>,
  qualifiersPerGroup: number,
  opts: KnockoutOptions = {},
): MatchDraft[] {
  const labels = Object.keys(ranking).sort();
  const groupOf = new Map<number, string>();
  const seeds: number[] = [];
  for (let place = 0; place < qualifiersPerGroup; place++) {
    for (const label of labels) {
      const id = ranking[label][place];
      if (id !== undefined) {
        seeds.push(id);
        groupOf.set(id, label);
      }
    }
  }

  const matches = knockoutBracket(seeds, opts);
  const firstRound = matches.filter((m) => m.stage === "knockout" && m.round === 0 && m.leg === 1);

  // desfaz confrontos do mesmo grupo trocando o visitante com o jogo vizinho
  for (let i = 0; i < firstRound.length; i++) {
    const m = firstRound[i];
    if (m.home_player_id === null || m.away_player_id === null) continue;
    if (groupOf.get(m.home_player_id) !== groupOf.get(m.away_player_id)) continue;
    for (let j = 0; j < firstRound.length; j++) {
      const o = firstRound[(i + 1 + j) % firstRound.length];
      if (o === m || o.away_player_id === null || o.home_player_id === null) continue;
      const okForM = groupOf.get(o.away_player_id) !== groupOf.get(m.home_player_id);
      const okForO = groupOf.get(m.away_player_id) !== groupOf.get(o.home_player_id);
      if (okForM && okForO) {
        [m.away_player_id, o.away_player_id] = [o.away_player_id, m.away_player_id];
        break;
      }
    }
  }

  // mantém o jogo de volta coerente com a ida
  for (const m of matches) {
    if (m.stage !== "knockout" || m.round !== 0 || m.leg !== 2) continue;
    const ida = firstRound.find((f) => f.position === m.position)!;
    m.home_player_id = ida.away_player_id;
    m.away_player_id = ida.home_player_id;
  }

  return matches;
}
