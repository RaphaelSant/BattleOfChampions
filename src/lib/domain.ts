import type { Json, Tables } from "@/types/database";

export type Format = "league_single" | "league_double" | "knockout" | "groups_knockout";
export type Stage = "league" | "group" | "knockout" | "third_place";
export type TournamentStatus = "draft" | "active" | "finished";
export type MemberRole = "owner" | "editor" | "viewer";
export type Tiebreaker = "wins" | "goal_difference" | "goals_for" | "head_to_head";

export interface TournamentSettings {
  points_win: number;
  points_draw: number;
  /** Mata-mata: 1 = jogo único, 2 = ida e volta (a final é sempre jogo único). */
  knockout_legs: 1 | 2;
  third_place: boolean;
  groups_count: number;
  qualifiers_per_group: number;
  tiebreakers: Tiebreaker[];
}

export const DEFAULT_SETTINGS: TournamentSettings = {
  points_win: 3,
  points_draw: 1,
  knockout_legs: 1,
  third_place: false,
  groups_count: 2,
  qualifiers_per_group: 2,
  tiebreakers: ["wins", "goal_difference", "goals_for", "head_to_head"],
};

export function parseSettings(raw: Json | null | undefined): TournamentSettings {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return { ...DEFAULT_SETTINGS, ...(obj as Partial<TournamentSettings>) };
}

export const FORMAT_LABELS: Record<Format, string> = {
  league_single: "Pontos corridos (só ida)",
  league_double: "Pontos corridos (ida e volta)",
  knockout: "Mata-mata",
  groups_knockout: "Grupos + mata-mata",
};

export const FORMAT_DESCRIPTIONS: Record<Format, string> = {
  league_single: "Todos jogam contra todos uma vez. Campeão é quem somar mais pontos.",
  league_double: "Todos contra todos em turno e returno, com mando invertido.",
  knockout: "Chaveamento eliminatório. Quem perde está fora.",
  groups_knockout: "Fase de grupos e os melhores de cada grupo vão para o mata-mata.",
};

export const STATUS_LABELS: Record<TournamentStatus, string> = {
  draft: "Rascunho",
  active: "Em andamento",
  finished: "Encerrado",
};

export const ROLE_LABELS: Record<MemberRole, string> = {
  owner: "Dono",
  editor: "Editor",
  viewer: "Visualizador",
};

/** Jogo gerado no app e enviado para start_tournament / start_knockout_stage. */
export interface MatchDraft {
  stage: Stage;
  group_label: string | null;
  round: number;
  position: number;
  leg: 1 | 2;
  home_player_id: number | null;
  away_player_id: number | null;
}

export type Player = Tables<"players">;
export type Tournament = Tables<"tournaments">;
export type Match = Tables<"matches">;
export type StandingRow = Tables<"tournament_standings">;
export type CareerStats = Tables<"player_career_stats">;
export type Profile = Tables<"profiles">;

export type Rng = () => number;

/** Fisher–Yates: embaralhamento sem viés; não altera o array recebido. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Nome do grupo pelo índice: 0 → "A". */
export const groupLabel = (index: number) => String.fromCharCode(65 + index);

/** Nome da fase do mata-mata a partir de quantas rodadas faltam. */
export function knockoutRoundName(round: number, totalRounds: number): string {
  const remaining = totalRounds - round;
  switch (remaining) {
    case 1:
      return "Final";
    case 2:
      return "Semifinal";
    case 3:
      return "Quartas de final";
    case 4:
      return "Oitavas de final";
    default:
      return `Rodada ${round + 1}`;
  }
}
