import { StyleSheet, View } from "react-native";
import { Icon, Surface, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import type { Match } from "@/lib/domain";
import { Bump, PressableScale } from "./motion";
import { PlayerAvatar } from "./PlayerAvatar";

export type PlayerLookup = Record<number, { name: string; nickname?: string | null; team_name?: string | null; avatar_url?: string | null }>;

type MatchLike = Pick<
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

/** Cartão de jogo no estilo placar. Clicável quando recebe `onPress`. */
export function MatchCard({
  match,
  players,
  onPress,
  caption,
  dense = false,
}: {
  match: MatchLike;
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

  // vencedor: no mata-mata vem do banco; nos pontos corridos, pelo placar
  const winnerId =
    finished && match.winner_player_id !== null
      ? match.winner_player_id
      : finished && match.home_goals !== match.away_goals
        ? (match.home_goals ?? 0) > (match.away_goals ?? 0)
          ? match.home_player_id
          : match.away_player_id
        : null;

  const side = (p: typeof home, id: number | null, align: "left" | "right") => {
    const isWinner = winnerId !== null && winnerId === id;
    const isLoser = winnerId !== null && winnerId !== id;
    return (
      <View style={[styles.side, align === "right" && styles.sideRight]}>
        {!dense && p ? <PlayerAvatar name={p.name} uri={p.avatar_url} size={34} /> : null}
        <View style={[styles.nameWrap, align === "right" && { alignItems: "flex-end" }]}>
          <Text
            variant="titleSmall"
            numberOfLines={1}
            style={{
              fontFamily: isWinner ? F.heavy : F.display,
              fontSize: dense ? 15 : 17,
              color: p ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
              opacity: isLoser ? 0.6 : 1,
              fontStyle: p ? "normal" : "italic",
              textAlign: align,
            }}
          >
            {p?.name ?? "A definir"}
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

  const winnerSide = winnerId === null ? null : winnerId === match.home_player_id ? "home" : "away";

  const card = (
    <Surface
      elevation={finished ? 1 : 0}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: finished ? "transparent" : theme.colors.outlineVariant,
        },
      ]}
    >
      {winnerSide ? (
        <View
          style={[
            styles.winnerBar,
            winnerSide === "home" ? { left: 0 } : { right: 0 },
            { backgroundColor: theme.colors.primary },
          ]}
        />
      ) : null}
      {caption ? (
        <Text variant="labelSmall" style={[styles.caption, { color: theme.colors.onSurfaceVariant }]}>
          {caption}
        </Text>
      ) : null}
      <View style={styles.row}>
        {side(home, match.home_player_id, "left")}
        <Bump value={`${match.home_goals}-${match.away_goals}-${match.status}`}>
          <View
            style={[
              styles.score,
              { backgroundColor: finished ? theme.colors.inverseSurface : theme.colors.surfaceVariant },
            ]}
          >
            {finished ? (
              <>
                <Text style={[styles.scoreText, { color: theme.colors.inverseOnSurface }]}>
                  {match.home_goals}
                  <Text style={[styles.scoreSep, { color: theme.colors.inverseOnSurface }]}> – </Text>
                  {match.away_goals}
                </Text>
                {hasPens ? (
                  <Text style={[styles.pens, { color: theme.colors.inverseOnSurface }]}>
                    pên. {match.home_penalties}–{match.away_penalties}
                  </Text>
                ) : null}
              </>
            ) : (
              <View style={styles.vs}>
                <Icon source={onPress ? "plus-circle-outline" : "soccer"} size={16} color={theme.colors.onSurfaceVariant} />
                <Text style={[styles.vsText, { color: theme.colors.onSurfaceVariant }]}>{onPress ? "Placar" : "vs"}</Text>
              </View>
            )}
          </View>
        </Bump>
        {side(away, match.away_player_id, "right")}
      </View>
    </Surface>
  );

  if (!onPress) return card;
  const label = `${home?.name ?? "A definir"} contra ${away?.name ?? "A definir"}${
    finished ? `, ${match.home_goals} a ${match.away_goals}. Toque para editar` : ". Toque para lançar o placar"
  }`;
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {card}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, overflow: "hidden" },
  winnerBar: { position: "absolute", top: 0, bottom: 0, width: 4 },
  caption: { marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.8, fontFamily: F.semibold },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  side: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  sideRight: { flexDirection: "row-reverse" },
  nameWrap: { flex: 1, minWidth: 0 },
  score: {
    minWidth: 78,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
  },
  scoreText: { fontFamily: F.heavy, fontSize: 24, lineHeight: 28, fontVariant: ["tabular-nums"] },
  scoreSep: { fontFamily: F.display, fontSize: 18 },
  pens: { fontFamily: F.semibold, fontSize: 10, letterSpacing: 0.4, opacity: 0.85 },
  vs: { alignItems: "center" },
  vsText: { fontFamily: F.semibold, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8 },
});
