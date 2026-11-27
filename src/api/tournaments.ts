import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  type Format,
  type Match,
  type MatchDraft,
  type MemberRole,
  type Player,
  type StandingRow,
  type Tournament,
  type TournamentSettings,
} from "@/lib/domain";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import type { Json } from "@/types/database";
import { keys, unwrap } from "./client";

export type TournamentWithMeta = Tournament & {
  myRole: MemberRole;
  playerCount: number;
  champion: Pick<Player, "id" | "name" | "nickname"> | null;
};

export function useTournaments() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.tournaments,
    enabled: !!userId,
    queryFn: async (): Promise<TournamentWithMeta[]> => {
      const rows = unwrap(
        await supabase
          .from("tournaments")
          .select(
            "*, tournament_members(user_id, role), tournament_players(count), champion:players!tournaments_champion_player_id_fkey(id, name, nickname)",
          )
          .order("created_at", { ascending: false }),
      );
      return rows.map(({ tournament_members, tournament_players, champion, ...t }) => ({
        ...t,
        myRole: (tournament_members.find((m) => m.user_id === userId)?.role ?? "viewer") as MemberRole,
        playerCount: (tournament_players as unknown as { count: number }[])[0]?.count ?? 0,
        champion: champion ?? null,
      }));
    },
  });
}

export function useTournament(id: number) {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.tournament(id),
    enabled: !!userId && Number.isFinite(id),
    queryFn: async () => {
      const t = unwrap(
        await supabase.from("tournaments").select("*, tournament_members(user_id, role)").eq("id", id).single(),
      );
      const { tournament_members, ...tournament } = t;
      const myRole = (tournament_members.find((m) => m.user_id === userId)?.role ?? "viewer") as MemberRole;
      return { tournament: tournament as Tournament, myRole };
    },
  });
}

export type Participant = Player & { group_label: string | null; seed: number | null };

export function useParticipants(id: number) {
  return useQuery({
    queryKey: keys.participants(id),
    queryFn: async (): Promise<Participant[]> => {
      const rows = unwrap(
        await supabase.from("tournament_players").select("group_label, seed, player:players(*)").eq("tournament_id", id),
      );
      return rows
        .filter((r) => r.player)
        .map((r) => ({ ...r.player!, group_label: r.group_label, seed: r.seed }))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    },
  });
}

export function useMatches(id: number) {
  return useQuery({
    queryKey: keys.matches(id),
    queryFn: async (): Promise<Match[]> =>
      unwrap(
        await supabase
          .from("matches")
          .select("*")
          .eq("tournament_id", id)
          .order("stage")
          .order("round")
          .order("position")
          .order("leg"),
      ),
  });
}

export function useStandings(id: number) {
  return useQuery({
    queryKey: keys.standings(id),
    queryFn: async (): Promise<StandingRow[]> =>
      unwrap(await supabase.from("tournament_standings").select("*").eq("tournament_id", id)),
  });
}

/** Placar ao vivo: qualquer alteração em jogos do torneio atualiza as telas. */
export function useLiveTournament(id: number) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!Number.isFinite(id)) return;
    const channel = supabase
      .channel(`tournament-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches", filter: `tournament_id=eq.${id}` },
        () => {
          qc.invalidateQueries({ queryKey: keys.matches(id) });
          qc.invalidateQueries({ queryKey: keys.standings(id) });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, qc]);
}

function useInvalidateTournament() {
  const qc = useQueryClient();
  return (id?: number) => {
    qc.invalidateQueries({ queryKey: keys.tournaments });
    qc.invalidateQueries({ queryKey: keys.career });
    if (id !== undefined) {
      qc.invalidateQueries({ queryKey: keys.tournament(id) });
      qc.invalidateQueries({ queryKey: keys.participants(id) });
      qc.invalidateQueries({ queryKey: keys.matches(id) });
      qc.invalidateQueries({ queryKey: keys.standings(id) });
    }
  };
}

export interface CreateTournamentInput {
  name: string;
  format: Format;
  settings: TournamentSettings;
  participants: { player_id: number; group_label: string | null; seed: number | null }[];
  /** se informado, o torneio já é iniciado com estes jogos */
  matches?: MatchDraft[];
}

export function useCreateTournament() {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async (input: CreateTournamentInput): Promise<number> => {
      const t = unwrap(
        await supabase
          .from("tournaments")
          .insert({ name: input.name.trim(), format: input.format, settings: input.settings as unknown as Json })
          .select("id")
          .single(),
      );
      if (input.participants.length) {
        unwrap(
          await supabase
            .from("tournament_players")
            .insert(input.participants.map((p) => ({ ...p, tournament_id: t.id }))),
        );
      }
      if (input.matches?.length) {
        unwrap(await supabase.rpc("start_tournament", { tid: t.id, matches: input.matches as unknown as Json }));
      }
      return t.id;
    },
    onSuccess: (id) => invalidate(id),
  });
}

export function useUpdateTournament(id: number) {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async (
      patch: Partial<Pick<Tournament, "name" | "is_public" | "public_slug">> & { settings?: TournamentSettings },
    ) =>
      unwrap(
        await supabase
          .from("tournaments")
          .update({ ...patch, settings: patch.settings as unknown as Json | undefined })
          .eq("id", id)
          .select()
          .single(),
      ),
    onSuccess: () => invalidate(id),
  });
}

/** Substitui participantes (e grupos) de um torneio em rascunho. */
export function useSetParticipants(id: number) {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async (participants: { player_id: number; group_label: string | null; seed: number | null }[]) => {
      unwrap(await supabase.from("tournament_players").delete().eq("tournament_id", id));
      if (participants.length) {
        unwrap(
          await supabase.from("tournament_players").insert(participants.map((p) => ({ ...p, tournament_id: id }))),
        );
      }
    },
    onSuccess: () => invalidate(id),
  });
}

export function useStartTournament(id: number) {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async (matches: MatchDraft[]) => {
      unwrap(await supabase.rpc("start_tournament", { tid: id, matches: matches as unknown as Json }));
    },
    onSuccess: () => invalidate(id),
  });
}

export function useStartKnockout(id: number) {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async (matches: MatchDraft[]) => {
      unwrap(await supabase.rpc("start_knockout_stage", { tid: id, matches: matches as unknown as Json }));
    },
    onSuccess: () => invalidate(id),
  });
}

export function useFinishTournament(id: number) {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async (champion: number | null) => {
      unwrap(await supabase.rpc("finish_tournament", { tid: id, champion: champion as number }));
    },
    onSuccess: () => invalidate(id),
  });
}

export function useReopenTournament(id: number) {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async () => {
      unwrap(await supabase.rpc("reopen_tournament", { tid: id }));
    },
    onSuccess: () => invalidate(id),
  });
}

export function useResetTournament(id: number) {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async () => {
      unwrap(await supabase.rpc("reset_tournament", { tid: id }));
    },
    onSuccess: () => invalidate(id),
  });
}

export function useDeleteTournament() {
  const invalidate = useInvalidateTournament();
  return useMutation({
    mutationFn: async (id: number) => {
      unwrap(await supabase.from("tournaments").delete().eq("id", id));
    },
    onSuccess: () => invalidate(),
  });
}

export interface ScoreInput {
  matchId: number;
  tournamentId: number;
  home_goals: number | null;
  away_goals: number | null;
  home_penalties: number | null;
  away_penalties: number | null;
  status: "scheduled" | "finished";
}

/** Lança/edita o placar com atualização otimista. */
export function useSaveScore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, tournamentId: _t, ...patch }: ScoreInput) =>
      unwrap(await supabase.from("matches").update(patch).eq("id", matchId).select().single()),
    onMutate: async (input) => {
      const key = keys.matches(input.tournamentId);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<Match[]>(key);
      qc.setQueryData<Match[]>(key, (old) =>
        old?.map((m) =>
          m.id === input.matchId
            ? {
                ...m,
                home_goals: input.home_goals,
                away_goals: input.away_goals,
                home_penalties: input.home_penalties,
                away_penalties: input.away_penalties,
                status: input.status,
              }
            : m,
        ),
      );
      return { previous };
    },
    onError: (_e, input, ctx) => {
      if (ctx?.previous) qc.setQueryData(keys.matches(input.tournamentId), ctx.previous);
    },
    onSettled: (_d, _e, input) => {
      qc.invalidateQueries({ queryKey: keys.matches(input.tournamentId) });
      qc.invalidateQueries({ queryKey: keys.standings(input.tournamentId) });
      qc.invalidateQueries({ queryKey: keys.career });
    },
  });
}
