// Gerado a partir do schema do Supabase (generate_typescript_types).
// Regenere após alterar as migrations.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      matches: {
        Row: {
          away_goals: number | null;
          away_penalties: number | null;
          away_player_id: number | null;
          created_at: string;
          group_label: string | null;
          home_goals: number | null;
          home_penalties: number | null;
          home_player_id: number | null;
          id: number;
          leg: number;
          played_at: string | null;
          position: number;
          round: number;
          stage: string;
          status: string;
          tournament_id: number;
          updated_at: string;
          winner_player_id: number | null;
        };
        Insert: {
          away_goals?: number | null;
          away_penalties?: number | null;
          away_player_id?: number | null;
          created_at?: string;
          group_label?: string | null;
          home_goals?: number | null;
          home_penalties?: number | null;
          home_player_id?: number | null;
          id?: never;
          leg?: number;
          played_at?: string | null;
          position?: number;
          round: number;
          stage: string;
          status?: string;
          tournament_id: number;
          updated_at?: string;
          winner_player_id?: number | null;
        };
        Update: {
          away_goals?: number | null;
          away_penalties?: number | null;
          away_player_id?: number | null;
          created_at?: string;
          group_label?: string | null;
          home_goals?: number | null;
          home_penalties?: number | null;
          home_player_id?: number | null;
          id?: never;
          leg?: number;
          played_at?: string | null;
          position?: number;
          round?: number;
          stage?: string;
          status?: string;
          tournament_id?: number;
          updated_at?: string;
          winner_player_id?: number | null;
        };
        Relationships: [
          { foreignKeyName: "matches_away_player_id_fkey"; columns: ["away_player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "matches_home_player_id_fkey"; columns: ["home_player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "matches_tournament_id_fkey"; columns: ["tournament_id"]; isOneToOne: false; referencedRelation: "tournaments"; referencedColumns: ["id"] },
          { foreignKeyName: "matches_winner_player_id_fkey"; columns: ["winner_player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
        ];
      };
      players: {
        Row: {
          archived_at: string | null;
          avatar_url: string | null;
          created_at: string;
          id: number;
          name: string;
          nickname: string | null;
          owner_id: string;
          team_name: string | null;
        };
        Insert: {
          archived_at?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          id?: never;
          name: string;
          nickname?: string | null;
          owner_id?: string;
          team_name?: string | null;
        };
        Update: {
          archived_at?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          id?: never;
          name?: string;
          nickname?: string | null;
          owner_id?: string;
          team_name?: string | null;
        };
        Relationships: [
          { foreignKeyName: "players_owner_id_fkey"; columns: ["owner_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      profiles: {
        Row: { avatar_url: string | null; created_at: string; display_name: string; id: string };
        Insert: { avatar_url?: string | null; created_at?: string; display_name: string; id: string };
        Update: { avatar_url?: string | null; created_at?: string; display_name?: string; id?: string };
        Relationships: [];
      };
      tournament_invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          created_by: string;
          expires_at: string;
          id: number;
          role: string;
          token: string;
          tournament_id: number;
        };
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          created_by?: string;
          expires_at?: string;
          id?: never;
          role?: string;
          token?: string;
          tournament_id: number;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          created_by?: string;
          expires_at?: string;
          id?: never;
          role?: string;
          token?: string;
          tournament_id?: number;
        };
        Relationships: [
          { foreignKeyName: "tournament_invites_tournament_id_fkey"; columns: ["tournament_id"]; isOneToOne: false; referencedRelation: "tournaments"; referencedColumns: ["id"] },
        ];
      };
      tournament_members: {
        Row: { created_at: string; role: string; tournament_id: number; user_id: string };
        Insert: { created_at?: string; role: string; tournament_id: number; user_id: string };
        Update: { created_at?: string; role?: string; tournament_id?: number; user_id?: string };
        Relationships: [
          { foreignKeyName: "tournament_members_tournament_id_fkey"; columns: ["tournament_id"]; isOneToOne: false; referencedRelation: "tournaments"; referencedColumns: ["id"] },
          { foreignKeyName: "tournament_members_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      tournament_players: {
        Row: { created_at: string; group_label: string | null; player_id: number; seed: number | null; tournament_id: number };
        Insert: { created_at?: string; group_label?: string | null; player_id: number; seed?: number | null; tournament_id: number };
        Update: { created_at?: string; group_label?: string | null; player_id?: number; seed?: number | null; tournament_id?: number };
        Relationships: [
          { foreignKeyName: "tournament_players_player_id_fkey"; columns: ["player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "tournament_players_tournament_id_fkey"; columns: ["tournament_id"]; isOneToOne: false; referencedRelation: "tournaments"; referencedColumns: ["id"] },
        ];
      };
      tournaments: {
        Row: {
          champion_player_id: number | null;
          created_at: string;
          finished_at: string | null;
          format: string;
          id: number;
          is_public: boolean;
          name: string;
          owner_id: string;
          public_slug: string | null;
          settings: Json;
          started_at: string | null;
          status: string;
        };
        Insert: {
          champion_player_id?: number | null;
          created_at?: string;
          finished_at?: string | null;
          format: string;
          id?: never;
          is_public?: boolean;
          name: string;
          owner_id?: string;
          public_slug?: string | null;
          settings?: Json;
          started_at?: string | null;
          status?: string;
        };
        Update: {
          champion_player_id?: number | null;
          created_at?: string;
          finished_at?: string | null;
          format?: string;
          id?: never;
          is_public?: boolean;
          name?: string;
          owner_id?: string;
          public_slug?: string | null;
          settings?: Json;
          started_at?: string | null;
          status?: string;
        };
        Relationships: [
          { foreignKeyName: "tournaments_champion_player_id_fkey"; columns: ["champion_player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "tournaments_owner_id_fkey"; columns: ["owner_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
    };
    Views: {
      player_career_stats: {
        Row: {
          draws: number | null;
          goals_against: number | null;
          goals_for: number | null;
          losses: number | null;
          name: string | null;
          owner_id: string | null;
          played: number | null;
          player_id: number | null;
          titles: number | null;
          tournaments: number | null;
          wins: number | null;
        };
        Relationships: [];
      };
      tournament_standings: {
        Row: {
          avatar_url: string | null;
          draws: number | null;
          goal_difference: number | null;
          goals_against: number | null;
          goals_for: number | null;
          group_label: string | null;
          losses: number | null;
          name: string | null;
          nickname: string | null;
          played: number | null;
          player_id: number | null;
          points: number | null;
          team_name: string | null;
          tournament_id: number | null;
          wins: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      accept_invite: { Args: { invite_token: string }; Returns: number };
      finish_tournament: { Args: { champion: number | null; tid: number }; Returns: undefined };
      get_public_tournament: { Args: { slug: string }; Returns: Json };
      reopen_tournament: { Args: { tid: number }; Returns: undefined };
      reset_tournament: { Args: { tid: number }; Returns: undefined };
      start_knockout_stage: { Args: { matches: Json; tid: number }; Returns: undefined };
      start_tournament: { Args: { matches: Json; tid: number }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof (PublicSchema["Tables"] & PublicSchema["Views"])> =
  (PublicSchema["Tables"] & PublicSchema["Views"])[T] extends { Row: infer R } ? R : never;
