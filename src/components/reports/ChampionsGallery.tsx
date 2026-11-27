import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import { FORMAT_LABELS } from "@/lib/domain";
import type { GalleryEntry } from "@/lib/reports/career";
import { trophyGold } from "@/theme";
import { FadeIn, PressableScale } from "../motion";
import type { PlayerLookup } from "../MatchCard";
import { PlayerAvatar } from "../PlayerAvatar";
import { EmptyState } from "../States";
import { formatDate } from "./common";

/** Linha do tempo dos torneios encerrados com campeão, vice e números da edição. */
export function ChampionsGallery({
  entries,
  players,
  onOpen,
}: {
  entries: GalleryEntry[];
  players: PlayerLookup;
  onOpen: (tournamentId: number) => void;
}) {
  const theme = useTheme();
  if (!entries.length)
    return (
      <EmptyState
        icon="trophy-outline"
        title="Nenhum campeão ainda"
        description="Quando um torneio for encerrado, o campeão aparece aqui."
      />
    );

  // contagem de títulos para o "×N" ao lado do nome
  const titleCount = new Map<number, number>();
  for (const e of entries) if (e.championId) titleCount.set(e.championId, (titleCount.get(e.championId) ?? 0) + 1);

  return (
    <View style={styles.list}>
      {entries.map((e, i) => {
        const champ = e.championId ? players[e.championId] : undefined;
        const vice = e.viceId ? players[e.viceId] : undefined;
        const third = e.thirdId ? players[e.thirdId] : undefined;
        return (
          <FadeIn key={e.tournament.id} index={i} style={styles.item}>
            {/* linha do tempo */}
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: trophyGold }]} />
              {i < entries.length - 1 ? <View style={[styles.line, { backgroundColor: theme.colors.outlineVariant }]} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 14 }}>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 6 }}>
                {formatDate(e.tournament.finished_at)}
              </Text>
              <PressableScale onPress={() => onOpen(e.tournament.id)} accessibilityRole="link" accessibilityLabel={`Abrir ${e.tournament.name}`}>
                <LinearGradient
                  colors={theme.dark ? ["#3A2E00", "#2B2000"] : ["#FFF3C4", "#FFE08A"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.card}
                >
                  <View style={styles.cardHead}>
                    <Text style={[styles.tName, { color: theme.colors.onTertiaryContainer }]} numberOfLines={1}>
                      {e.tournament.name}
                    </Text>
                    <Text variant="labelMedium" style={{ color: theme.colors.onTertiaryContainer, opacity: 0.75 }}>
                      {FORMAT_LABELS[e.format]}
                    </Text>
                  </View>
                  <View style={styles.champRow}>
                    <View>
                      <PlayerAvatar name={champ?.name ?? "?"} uri={champ?.avatar_url} size={52} />
                      <View style={[styles.badge, { backgroundColor: trophyGold }]}>
                        <MaterialCommunityIcons name="trophy" size={12} color="#FFFFFF" />
                      </View>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text variant="labelSmall" style={{ color: theme.colors.onTertiaryContainer, letterSpacing: 1 }}>
                        CAMPEÃO
                      </Text>
                      <Text style={[styles.champName, { color: theme.colors.onTertiaryContainer }]} numberOfLines={1}>
                        {champ?.name ?? "—"}
                        {e.championId && (titleCount.get(e.championId) ?? 0) > 1 ? `  ×${titleCount.get(e.championId)}` : ""}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.meta}>
                    {vice ? <Meta icon="medal-outline" text={`Vice: ${vice.name}`} /> : null}
                    {third ? <Meta icon="podium-bronze" text={`3º: ${third.name}`} /> : null}
                    {e.bestAttack ? (
                      <Meta icon="soccer" text={`Ataque: ${players[e.bestAttack.playerId]?.name ?? "?"} (${e.bestAttack.goals})`} />
                    ) : null}
                    <Meta icon="account-group" text={`${e.players} jogadores · ${e.games} jogos · ${e.goals} gols`} />
                  </View>
                </LinearGradient>
              </PressableScale>
            </View>
          </FadeIn>
        );
      })}
    </View>
  );
}

function Meta({ icon, text }: { icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.metaItem}>
      <MaterialCommunityIcons name={icon} size={14} color={theme.colors.onTertiaryContainer} />
      <Text variant="bodySmall" style={{ color: theme.colors.onTertiaryContainer }} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  item: { flexDirection: "row", gap: 12 },
  rail: { width: 16, alignItems: "center", paddingTop: 4 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  line: { width: 2, flex: 1, marginTop: 4 },
  card: { borderRadius: 18, padding: 16, gap: 12 },
  cardHead: { gap: 2 },
  tName: { fontFamily: F.heavy, fontSize: 20 },
  champRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  champName: { fontFamily: F.heavy, fontSize: 22 },
  meta: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
});
