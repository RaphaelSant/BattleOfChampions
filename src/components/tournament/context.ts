import { useMemo } from "react";
import { type Participant, useMatches, useParticipants, useStandings, useTournament } from "@/api/tournaments";
import {
  type Format,
  type Match,
  type MemberRole,
  parseSettings,
  type Tournament,
  type TournamentSettings,
} from "@/lib/domain";
import { rankByGroup, type RankedRow } from "@/lib/standings";
import type { PlayerLookup } from "../MatchCard";

export interface TournamentData {
  tournament: Tournament;
  format: Format;
  settings: TournamentSettings;
  myRole: MemberRole;
  canEdit: boolean;
  isOwner: boolean;
  participants: Participant[];
  lookup: PlayerLookup;
  matches: Match[];
  ranking: Record<string, RankedRow[]>;
  groupMatches: Match[];
  knockoutMatches: Match[];
  /** campeão sugerido (1º da tabela ou vencedor da final) */
  suggestedChampion: number | null;
  allFinished: boolean;
  groupStageDone: boolean;
}

/** Junta tudo o que as abas do torneio precisam. */
export function useTournamentData(id: number) {
  const t = useTournament(id);
  const participants = useParticipants(id);
  const matches = useMatches(id);
  const standings = useStandings(id);

  const data = useMemo<TournamentData | null>(() => {
    if (!t.data || !participants.data || !matches.data || !standings.data) return null;
    const { tournament, myRole } = t.data;
    const format = tournament.format as Format;
    const settings = parseSettings(tournament.settings);
    const lookup: PlayerLookup = Object.fromEntries(participants.data.map((p) => [p.id, p]));
    const ranking = rankByGroup(standings.data, matches.data, settings.tiebreakers, {
      win: settings.points_win,
      draw: settings.points_draw,
    });
    const groupMatches = matches.data.filter((m) => m.stage === "league" || m.stage === "group");
    const knockoutMatches = matches.data.filter((m) => m.stage === "knockout" || m.stage === "third_place");
    const allFinished = matches.data.length > 0 && matches.data.every((m) => m.status === "finished");
    const groupStageDone =
      format === "groups_knockout" && groupMatches.length > 0 && groupMatches.every((m) => m.status === "finished");

    let suggestedChampion: number | null = null;
    if (format === "league_single" || format === "league_double") {
      suggestedChampion = ranking[""]?.[0]?.playerId ?? null;
    } else {
      const ko = matches.data.filter((m) => m.stage === "knockout");
      const lastRound = ko.length ? Math.max(...ko.map((m) => m.round)) : -1;
      suggestedChampion = ko.find((m) => m.round === lastRound && m.winner_player_id)?.winner_player_id ?? null;
    }

    return {
      tournament,
      format,
      settings,
      myRole,
      canEdit: myRole === "owner" || myRole === "editor",
      isOwner: myRole === "owner",
      participants: participants.data,
      lookup,
      matches: matches.data,
      ranking,
      groupMatches,
      knockoutMatches,
      suggestedChampion,
      allFinished,
      groupStageDone,
    };
  }, [t.data, participants.data, matches.data, standings.data]);

  const queries = [t, participants, matches, standings];
  return {
    data,
    isLoading: queries.some((q) => q.isLoading),
    error: queries.find((q) => q.error)?.error ?? null,
    refetch: () => Promise.all(queries.map((q) => q.refetch())),
    isRefetching: queries.some((q) => q.isRefetching),
  };
}
