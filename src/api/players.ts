import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CareerStats, Player } from "@/lib/domain";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { keys, unwrap } from "./client";

export interface PlayerInput {
  name: string;
  nickname?: string | null;
  team_name?: string | null;
}

const clean = (p: PlayerInput) => ({
  name: p.name.trim(),
  nickname: p.nickname?.trim() || null,
  team_name: p.team_name?.trim() || null,
});

/** Elenco do usuário logado (inclui arquivados). */
export function usePlayers() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.players,
    enabled: !!userId,
    queryFn: async (): Promise<Player[]> =>
      unwrap(await supabase.from("players").select("*").eq("owner_id", userId!).order("name")),
  });
}

export function useCareerStats() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.career,
    enabled: !!userId,
    queryFn: async (): Promise<CareerStats[]> =>
      unwrap(await supabase.from("player_career_stats").select("*").eq("owner_id", userId!)),
  });
}

export function usePlayer(id: number) {
  return useQuery({
    queryKey: keys.player(id),
    queryFn: async () => {
      const player = unwrap(await supabase.from("players").select("*").eq("id", id).single());
      const stats = unwrap(
        await supabase.from("player_career_stats").select("*").eq("player_id", id).maybeSingle(),
      );
      const tournaments = unwrap(
        await supabase
          .from("tournament_players")
          .select("tournament:tournaments(id, name, format, status, champion_player_id, created_at)")
          .eq("player_id", id),
      );
      return {
        player,
        stats,
        tournaments: tournaments
          .map((t) => t.tournament)
          .filter((t): t is NonNullable<typeof t> => !!t)
          .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      };
    },
  });
}

function useInvalidatePlayers() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: keys.players });
    qc.invalidateQueries({ queryKey: keys.career });
    qc.invalidateQueries({ queryKey: ["player"] });
  };
}

export function useCreatePlayers() {
  const invalidate = useInvalidatePlayers();
  return useMutation({
    mutationFn: async (players: PlayerInput[]): Promise<Player[]> =>
      unwrap(await supabase.from("players").insert(players.map(clean)).select()),
    onSuccess: invalidate,
  });
}

export function useUpdatePlayer() {
  const invalidate = useInvalidatePlayers();
  return useMutation({
    mutationFn: async ({ id, ...input }: PlayerInput & { id: number }) =>
      unwrap(await supabase.from("players").update(clean(input)).eq("id", id).select().single()),
    onSuccess: invalidate,
  });
}

export function useSetPlayerPhoto() {
  const invalidate = useInvalidatePlayers();
  return useMutation({
    mutationFn: async ({ id, avatar_url }: { id: number; avatar_url: string | null }) =>
      unwrap(await supabase.from("players").update({ avatar_url }).eq("id", id).select().single()),
    onSuccess: invalidate,
  });
}

export function useArchivePlayer() {
  const invalidate = useInvalidatePlayers();
  return useMutation({
    mutationFn: async ({ id, archived }: { id: number; archived: boolean }) =>
      unwrap(
        await supabase
          .from("players")
          .update({ archived_at: archived ? new Date().toISOString() : null })
          .eq("id", id)
          .select()
          .single(),
      ),
    onSuccess: invalidate,
  });
}

/** Exclui; se o jogador já participou de torneios o banco recusa (use arquivar). */
export function useDeletePlayer() {
  const invalidate = useInvalidatePlayers();
  return useMutation({
    mutationFn: async (id: number) => {
      unwrap(await supabase.from("players").delete().eq("id", id));
    },
    onSuccess: invalidate,
  });
}
