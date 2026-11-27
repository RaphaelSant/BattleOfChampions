import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Match, MemberRole, Profile } from "@/lib/domain";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { keys, unwrap } from "./client";

export interface Member {
  user_id: string;
  role: MemberRole;
  profile: Pick<Profile, "display_name" | "avatar_url"> | null;
}

export function useMembers(tournamentId: number) {
  return useQuery({
    queryKey: keys.members(tournamentId),
    queryFn: async (): Promise<Member[]> => {
      const rows = unwrap(
        await supabase
          .from("tournament_members")
          .select("user_id, role, profile:profiles(display_name, avatar_url)")
          .eq("tournament_id", tournamentId),
      );
      const order = { owner: 0, editor: 1, viewer: 2 } as const;
      return (rows as Member[]).sort((a, b) => order[a.role] - order[b.role]);
    },
  });
}

export function useInvites(tournamentId: number, enabled: boolean) {
  return useQuery({
    queryKey: keys.invites(tournamentId),
    enabled,
    queryFn: async () =>
      unwrap(
        await supabase
          .from("tournament_invites")
          .select("*")
          .eq("tournament_id", tournamentId)
          .is("accepted_at", null)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false }),
      ),
  });
}

export function useCreateInvite(tournamentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (role: "editor" | "viewer") =>
      unwrap(
        await supabase.from("tournament_invites").insert({ tournament_id: tournamentId, role }).select().single(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.invites(tournamentId) }),
  });
}

export function useRevokeInvite(tournamentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inviteId: number) => {
      unwrap(await supabase.from("tournament_invites").delete().eq("id", inviteId));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.invites(tournamentId) }),
  });
}

export function useUpdateMemberRole(tournamentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: "editor" | "viewer" }) => {
      unwrap(
        await supabase
          .from("tournament_members")
          .update({ role })
          .eq("tournament_id", tournamentId)
          .eq("user_id", userId),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.members(tournamentId) }),
  });
}

export function useRemoveMember(tournamentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      unwrap(
        await supabase.from("tournament_members").delete().eq("tournament_id", tournamentId).eq("user_id", userId),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.members(tournamentId) });
      qc.invalidateQueries({ queryKey: keys.tournaments });
    },
  });
}

export function useAcceptInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (token: string): Promise<number> =>
      unwrap(await supabase.rpc("accept_invite", { invite_token: token })),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tournaments }),
  });
}

export function useProfile() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.profile,
    enabled: !!userId,
    queryFn: async () => unwrap(await supabase.from("profiles").select("*").eq("id", userId!).single()),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: async (patch: { display_name?: string; avatar_url?: string | null }) =>
      unwrap(
        await supabase
          .from("profiles")
          .update(patch.display_name !== undefined ? { ...patch, display_name: patch.display_name.trim() } : patch)
          .eq("id", userId!)
          .select()
          .single(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.profile }),
  });
}

export interface PublicTournament {
  tournament: {
    id: number;
    name: string;
    format: string;
    status: string;
    settings: Record<string, unknown>;
    champion_player_id: number | null;
    started_at: string | null;
    finished_at: string | null;
  };
  players: {
    id: number;
    name: string;
    nickname: string | null;
    team_name: string | null;
    avatar_url: string | null;
    group_label: string | null;
  }[];
  matches: Omit<Match, "tournament_id" | "created_at" | "updated_at">[];
}

export function usePublicTournament(slug: string) {
  return useQuery({
    queryKey: keys.publicTournament(slug),
    refetchInterval: 30_000,
    queryFn: async () =>
      unwrap(await supabase.rpc("get_public_tournament", { slug })) as unknown as PublicTournament | null,
  });
}
