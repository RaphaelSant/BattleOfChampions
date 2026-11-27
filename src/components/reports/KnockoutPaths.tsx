import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import type { KnockoutPath, KnockoutStep } from "@/lib/reports/tournament";
import { feedbackColors, trophyGold } from "@/theme";
import { FadeIn } from "../motion";
import type { PlayerLookup } from "../MatchCard";
import { PlayerAvatar } from "../PlayerAvatar";
import { ReportSection } from "./common";

const stepScore = (s: KnockoutStep) => {
  const pens = s.penaltiesFor !== null && s.penaltiesAgainst !== null ? ` (${s.penaltiesFor}-${s.penaltiesAgainst} pên.)` : "";
  return s.legs ? `${s.goalsFor}-${s.goalsAgainst}${s.legs > 1 ? " agr." : ""}${pens}` : "a jogar";
};

/** Para cada jogador: fases do mata-mata, adversários, placares e onde parou. */
export function KnockoutPaths({ paths, players }: { paths: KnockoutPath[]; players: PlayerLookup }) {
  const theme = useTheme();
  if (!paths.length) return null;
  const tone = (k: keyof typeof feedbackColors) => feedbackColors[k][theme.dark ? "dark" : "light"];

  return (
    <ReportSection
      title="Caminho no mata-mata"
      icon="tournament"
      subtitle="Quem cada jogador eliminou e por quem foi eliminado"
      padded={false}
    >
      <View style={{ paddingBottom: 8 }}>
        {paths.map((p, i) => {
          const champion = p.reached === "Campeão";
          return (
            <FadeIn key={p.playerId} index={i}>
              <View style={[styles.row, { borderTopColor: theme.colors.outlineVariant }]}>
                <View style={styles.who}>
                  <PlayerAvatar name={players[p.playerId]?.name ?? "?"} uri={players[p.playerId]?.avatar_url} size={36} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ fontFamily: F.bold, color: theme.colors.onSurface }}>
                      {players[p.playerId]?.name ?? "?"}
                    </Text>
                    <View style={styles.reached}>
                      {champion ? <MaterialCommunityIcons name="trophy" size={14} color={trophyGold} /> : null}
                      <Text
                        variant="labelMedium"
                        style={{ color: champion ? trophyGold : theme.colors.onSurfaceVariant, fontFamily: F.semibold }}
                      >
                        {p.reached}
                      </Text>
                    </View>
                  </View>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.steps}>
                  {p.steps.map((s, j) => {
                    const color = s.won === null ? theme.colors.outline : s.won ? tone("success") : tone("error");
                    return (
                      <View key={j} style={styles.stepWrap}>
                        {j > 0 ? (
                          <MaterialCommunityIcons name="chevron-right" size={16} color={theme.colors.outline} />
                        ) : null}
                        <View style={[styles.step, { borderLeftColor: color, backgroundColor: theme.colors.surfaceVariant }]}>
                          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            {s.roundName}
                          </Text>
                          <View style={styles.stepMain}>
                            <MaterialCommunityIcons
                              name={s.won === null ? "clock-outline" : s.won ? "check-circle" : "close-circle"}
                              size={14}
                              color={color}
                            />
                            <Text variant="labelLarge" numberOfLines={1} style={{ fontFamily: F.semibold, maxWidth: 110 }}>
                              {players[s.opponentId]?.name ?? "?"}
                            </Text>
                          </View>
                          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            {stepScore(s)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            </FadeIn>
          );
        })}
      </View>
    </ReportSection>
  );
}

const styles = StyleSheet.create({
  row: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  who: { flexDirection: "row", alignItems: "center", gap: 10 },
  reached: { flexDirection: "row", alignItems: "center", gap: 4 },
  steps: { alignItems: "center", gap: 2 },
  stepWrap: { flexDirection: "row", alignItems: "center", gap: 2 },
  step: { borderLeftWidth: 3, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, gap: 1 },
  stepMain: { flexDirection: "row", alignItems: "center", gap: 4 },
});
