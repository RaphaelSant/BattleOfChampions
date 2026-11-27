import type { PostgrestError } from "@supabase/supabase-js";

/** Lança o erro do Supabase ou devolve os dados. */
export function unwrap<T>(res: { data: T; error: PostgrestError | null }): NonNullable<T> {
  if (res.error) throw res.error;
  return res.data as NonNullable<T>;
}

export const keys = {
  profile: ["profile"] as const,
  players: ["players"] as const,
  career: ["career"] as const,
  /** histórico para relatórios; fica sob "career" para ser invalidado junto */
  rosterHistory: ["career", "history"] as const,
  player: (id: number) => ["player", id] as const,
  tournaments: ["tournaments"] as const,
  tournament: (id: number) => ["tournament", id] as const,
  participants: (id: number) => ["participants", id] as const,
  matches: (id: number) => ["matches", id] as const,
  standings: (id: number) => ["standings", id] as const,
  members: (id: number) => ["members", id] as const,
  invites: (id: number) => ["invites", id] as const,
  publicTournament: (slug: string) => ["public", slug] as const,
};
