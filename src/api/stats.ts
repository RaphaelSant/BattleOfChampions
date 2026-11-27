import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { usePlayers } from "@/api/players";
import type { HistoryMatch, HistoryParticipant, HistoryTournament, RosterHistory } from "@/lib/reports/career";
import { summarizeTournaments } from "@/lib/reports/career";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { keys, unwrap } from "./client";

const MATCH_COLUMNS =
  "id, tournament_id, stage, group_label, round, position, leg, home_player_id, away_player_id, home_goals, away_goals, home_penalties, away_penalties, status, winner_player_id, played_at";

const PAGE = 1000; // limite padrão de linhas por requisição do PostgREST

/** Busca todas as páginas de uma consulta (evita o corte em 1000 linhas). */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const rows = unwrap(await page(from, from + PAGE - 1) as { data: T[] | null; error: never });
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

/** Torneios do organizador (sem rascunhos), participantes e jogos finalizados. */
export function useRosterHistory() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.rosterHistory,
    enabled: !!userId,
    queryFn: async (): Promise<RosterHistory> => {
      const tournaments = unwrap(
        await supabase
          .from("tournaments")
          .select("id, name, format, status, settings, champion_player_id, started_at, finished_at, created_at")
          .eq("owner_id", userId!)
          .neq("status", "draft"),
      ) as HistoryTournament[];
      if (!tournaments.length) return { tournaments, participants: [], matches: [] };
      const ids = tournaments.map((t) => t.id);
      const [participants, matches] = await Promise.all([
        fetchAll<HistoryParticipant>((from, to) =>
          supabase.from("tournament_players").select("tournament_id, player_id, group_label").in("tournament_id", ids).range(from, to),
        ),
        fetchAll<HistoryMatch>((from, to) =>
          supabase
            .from("matches")
            .select(MATCH_COLUMNS)
            .in("tournament_id", ids)
            .eq("status", "finished")
            .order("id")
            .range(from, to),
        ),
      ]);
      return { tournaments, participants, matches };
    },
  });
}

/** Histórico já resumido por torneio + nomes dos jogadores do elenco. */
export function useCareerReports() {
  const history = useRosterHistory();
  const players = usePlayers();
  const names = useMemo(() => new Map((players.data ?? []).map((p) => [p.id, p.name])), [players.data]);
  const lookup = useMemo(() => Object.fromEntries((players.data ?? []).map((p) => [p.id, p])), [players.data]);
  const summaries = useMemo(
    () => (history.data && players.data ? summarizeTournaments(history.data, names) : null),
    [history.data, players.data, names],
  );
  return {
    summaries,
    names,
    lookup,
    players: players.data ?? [],
    isLoading: history.isLoading || players.isLoading,
    error: history.error ?? players.error,
    refetch: () => {
      void history.refetch();
      void players.refetch();
    },
    isRefetching: history.isRefetching,
  };
}
