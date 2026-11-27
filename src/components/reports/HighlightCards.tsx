import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StyleSheet, View } from "react-native";
import { Surface, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import type { Highlights, MatchHighlight, ReportMatch } from "@/lib/reports/tournament";
import { trophyGold } from "@/theme";
import { FadeIn } from "../motion";
import type { PlayerLookup } from "../MatchCard";
import { PlayerAvatar } from "../PlayerAvatar";
import { formatNumber, type IconName, StatTile, tileGrid } from "./common";

interface Card {
  key: string;
  icon: IconName;
  label: string;
  playerId?: number | null;
  value: string;
  caption?: string;
  gold?: boolean;
}

const scoreLine = (h: MatchHighlight<ReportMatch>, players: PlayerLookup) => {
  const m = h.match;
  const home = players[m.home_player_id!]?.name ?? "?";
  const away = players[m.away_player_id!]?.name ?? "?";
  return `${home} ${m.home_goals} × ${m.away_goals} ${away}`;
};

/** Cartões de destaque do torneio (campeão, recordes, números gerais). */
export function HighlightCards({
  highlights: h,
  players,
  championId,
  viceId,
}: {
  highlights: Highlights;
  players: PlayerLookup;
  championId?: number | null;
  viceId?: number | null;
}) {
  const theme = useTheme();
  const name = (id: number | null | undefined) => (id != null ? (players[id]?.name ?? "?") : "—");

  const cards: Card[] = [];
  if (championId) cards.push({ key: "champ", icon: "trophy", label: "Campeão", playerId: championId, value: name(championId), gold: true });
  if (viceId) cards.push({ key: "vice", icon: "medal-outline", label: "Vice-campeão", playerId: viceId, value: name(viceId) });
  if (h.bestAttack)
    cards.push({
      key: "attack",
      icon: "soccer",
      label: "Melhor ataque",
      playerId: h.bestAttack.playerId,
      value: name(h.bestAttack.playerId),
      caption: `${h.bestAttack.goals} gols em ${h.bestAttack.games} jogos`,
    });
  if (h.bestDefense)
    cards.push({
      key: "defense",
      icon: "shield-check-outline",
      label: "Melhor defesa",
      playerId: h.bestDefense.playerId,
      value: name(h.bestDefense.playerId),
      caption: `${h.bestDefense.conceded} sofridos · ${formatNumber(h.bestDefense.perGame)} por jogo`,
    });
  if (h.biggestWin)
    cards.push({
      key: "rout",
      icon: "lightning-bolt-outline",
      label: "Maior goleada",
      playerId: h.biggestWin.winnerId,
      value: scoreLine(h.biggestWin, players),
      caption: `Diferença de ${h.biggestWin.margin} gol${h.biggestWin.margin > 1 ? "s" : ""}`,
    });
  if (h.highestScoring && h.highestScoring.match.id !== h.biggestWin?.match.id)
    cards.push({
      key: "goals",
      icon: "fire",
      label: "Jogo com mais gols",
      value: scoreLine(h.highestScoring, players),
      caption: `${h.highestScoring.goals} gols`,
    });
  if (h.winStreak && h.winStreak.length > 1)
    cards.push({
      key: "streak",
      icon: "trending-up",
      label: "Maior sequência de vitórias",
      playerId: h.winStreak.playerId,
      value: name(h.winStreak.playerId),
      caption: `${h.winStreak.length} vitórias seguidas`,
    });
  if (h.unbeatenStreak && h.unbeatenStreak.length > (h.winStreak?.length ?? 0))
    cards.push({
      key: "unbeaten",
      icon: "shield-star-outline",
      label: "Maior invencibilidade",
      playerId: h.unbeatenStreak.playerId,
      value: name(h.unbeatenStreak.playerId),
      caption: `${h.unbeatenStreak.length} jogos sem perder`,
    });

  return (
    <View style={{ gap: 12 }}>
      <View style={tileGrid}>
        <StatTile icon="whistle" label="Jogos" value={h.games} />
        <StatTile icon="soccer" label="Gols" value={h.totalGoals} />
        <StatTile icon="chart-bar" label="Média por jogo" value={formatNumber(h.avgGoals)} />
        <StatTile icon="handshake-outline" label="Empates" value={h.draws} />
        {h.shootouts ? <StatTile icon="target" label="Pênaltis" value={h.shootouts} caption="decisões" /> : null}
      </View>
      <View style={styles.grid}>
        {cards.map((c, i) => (
          <FadeIn key={c.key} index={i} style={styles.cell}>
            <Surface
              elevation={1}
              style={[
                styles.card,
                { backgroundColor: c.gold ? theme.colors.tertiaryContainer : theme.colors.surface },
              ]}
            >
              <View style={styles.cardTop}>
                <MaterialCommunityIcons
                  name={c.icon}
                  size={18}
                  color={c.gold ? trophyGold : theme.colors.primary}
                />
                <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }} numberOfLines={1}>
                  {c.label}
                </Text>
              </View>
              <View style={styles.cardBody}>
                {c.playerId ? (
                  <PlayerAvatar name={players[c.playerId]?.name ?? "?"} uri={players[c.playerId]?.avatar_url} size={36} />
                ) : null}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.value, { color: theme.colors.onSurface }]} numberOfLines={2}>
                    {c.value}
                  </Text>
                  {c.caption ? (
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
                      {c.caption}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Surface>
          </FadeIn>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 },
  cell: { padding: 5, flexGrow: 1, flexBasis: 260 },
  card: { borderRadius: 16, padding: 14, gap: 10, height: "100%" },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardBody: { flexDirection: "row", alignItems: "center", gap: 10 },
  value: { fontFamily: F.bold, fontSize: 16 },
});
