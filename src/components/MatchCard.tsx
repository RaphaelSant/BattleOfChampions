import { Pressable, StyleSheet, View } from "react-native";
import { Icon, Surface, Text, useTheme } from "react-native-paper";
import type { Match } from "@/lib/domain";
import { PlayerAvatar } from "./PlayerAvatar";

export type PlayerLookup = Record<number, { name: string; nickname?: string | null; team_name?: string | null }>;

export function MatchCard({
  match,
  players,
  onPress,
  caption,
  dense = false,
}: {
  match: Pick<
    Match,
    | "home_player_id"
    | "away_player_id"
    | "home_goals"
    | "away_goals"
    | "home_penalties"
    | "away_penalties"
    | "status"
    | "winner_player_id"
    | "leg"
  >;
  players: PlayerLookup;
  onPress?: () => void;
  caption?: string;
  dense?: boolean;
}) {
  const theme = useTheme();
  const finished = match.status === "finished";
  const home = match.home_player_id !== null ? players[match.home_player_id] : undefined;
  const away = match.away_player_id !== null ? players[match.away_player_id] : undefined;
  const hasPens = finished && match.home_penalties !== null && match.away_penalties !== null;

  const side = (p: typeof home, id: number | null, align: "left" | "right") => {
    const isWinner = finished && match.winner_player_id !== null && match.winner_player_id === id;
    const name = p?.name ?? "A definir";
    return (
      <View style={[styles.side, align === "right" && styles.sideRight]}>
        {!dense && p ? <PlayerAvatar name={p.name} size={32} /> : null}
        <View style={[styles.nameWrap, align === "right" && { alignItems: "flex-end" }]}>
          <Text
            variant="titleSmall"
            numberOfLines={1}
            style={{
              fontWeight: isWinner ? "800" : "600",
              color: p ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
              fontStyle: p ? "normal" : "italic",
              textAlign: align,
            }}
          >
            {name}
          </Text>
          {p?.team_name && !dense ? (
            <Text variant="bodySmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant }}>
              {p.team_name}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  const content = (
    <Surface
      elevation={1}
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: finished ? "transparent" : theme.colors.outlineVariant },
      ]}
    >
      {caption ? (
        <Text variant="labelSmall" style={[styles.caption, { color: theme.colors.onSurfaceVariant }]}>
          {caption}
        </Text>
      ) : null}
      <View style={styles.row}>
        {side(home, match.home_player_id, "left")}
        <View
          style={[
            styles.score,
            { backgroundColor: finished ? theme.colors.primaryContainer : theme.colors.surfaceVariant },
          ]}
        >
          {finished ? (
            <>
              <Text variant="titleMedium" style={[styles.scoreText, { color: theme.colors.onPrimaryContainer }]}>
                {match.home_goals} × {match.away_goals}
              </Text>
              {hasPens ? (
                <Text variant="labelSmall" style={{ color: theme.colors.onPrimaryContainer }}>
                  pên. {match.home_penalties}–{match.away_penalties}
                </Text>
              ) : null}
            </>
          ) : (
            <Icon source="soccer" size={18} color={theme.colors.onSurfaceVariant} />
          )}
        </View>
        {side(away, match.away_player_id, "right")}
      </View>
    </Surface>
  );

  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${home?.name ?? "A definir"} contra ${away?.name ?? "A definir"}${finished ? `, ${match.home_goals} a ${match.away_goals}` : ", lançar placar"}`}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1 },
  caption: { marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.6 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  side: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  sideRight: { flexDirection: "row-reverse" },
  nameWrap: { flex: 1, minWidth: 0 },
  score: { minWidth: 72, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, alignItems: "center" },
  scoreText: { fontWeight: "800", fontVariant: ["tabular-nums"] },
});
