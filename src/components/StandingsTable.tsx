import { ScrollView, StyleSheet, View } from "react-native";
import { Surface, Text, useTheme } from "react-native-paper";
import type { Outcome } from "@/lib/reports/tournament";
import type { RankedRow } from "@/lib/standings";
import { FormBadges } from "./reports/common";
import { FadeIn } from "./motion";
import { PlayerAvatar } from "./PlayerAvatar";
import { F } from "@/fonts";

const COLS: { key: keyof RankedRow; label: string; hint: string }[] = [
  { key: "points", label: "P", hint: "Pontos" },
  { key: "played", label: "J", hint: "Jogos" },
  { key: "wins", label: "V", hint: "Vitórias" },
  { key: "draws", label: "E", hint: "Empates" },
  { key: "losses", label: "D", hint: "Derrotas" },
  { key: "goalsFor", label: "GP", hint: "Gols pró" },
  { key: "goalsAgainst", label: "GC", hint: "Gols contra" },
  { key: "goalDifference", label: "SG", hint: "Saldo de gols" },
];

/** Tabela de classificação; `qualifyCount` destaca a zona de classificação. */
export function StandingsTable({
  rows,
  title,
  qualifyCount = 0,
  championId,
  form,
}: {
  rows: RankedRow[];
  title?: string;
  qualifyCount?: number;
  championId?: number | null;
  /** últimos resultados por jogador (coluna "Forma") */
  form?: Record<number, Outcome[]>;
}) {
  const theme = useTheme();
  return (
    <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      {title ? (
        <Text variant="titleMedium" style={styles.title}>
          {title}
        </Text>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flex: 1, minWidth: form ? 690 : 560 }}>
          <View style={[styles.row, styles.header, { borderBottomColor: theme.colors.outlineVariant }]}>
            <Text variant="labelMedium" style={[styles.pos, styles.muted]}>
              #
            </Text>
            <Text variant="labelMedium" style={[styles.name, styles.muted]}>
              Jogador
            </Text>
            {COLS.map((c) => (
              <Text
                key={c.key}
                variant="labelMedium"
                style={[styles.num, styles.muted]}
                accessibilityLabel={c.hint}
              >
                {c.label}
              </Text>
            ))}
            {form ? (
              <Text variant="labelMedium" style={[styles.form, styles.muted]}>
                Últimos 5
              </Text>
            ) : null}
          </View>
          {rows.map((r, i) => {
            const qualified = i < qualifyCount;
            const champion = championId === r.playerId;
            return (
              <FadeIn key={r.playerId} index={i}>
              <View
                style={[
                  styles.row,
                  { borderBottomColor: theme.colors.outlineVariant },
                  qualified && { backgroundColor: theme.colors.primaryContainer + "66" },
                  champion && { backgroundColor: theme.colors.tertiaryContainer },
                ]}
              >
                <View style={styles.pos}>
                  <View
                    style={[
                      styles.posBadge,
                      qualified && { backgroundColor: theme.colors.primary },
                      champion && { backgroundColor: theme.colors.tertiary },
                    ]}
                  >
                    <Text
                      variant="labelLarge"
                      style={{ color: qualified || champion ? theme.colors.onPrimary : theme.colors.onSurface }}
                    >
                      {r.position}
                    </Text>
                  </View>
                </View>
                <View style={[styles.name, styles.nameRow]}>
                  <PlayerAvatar name={r.name} size={28} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="bodyLarge" numberOfLines={1} style={{ fontFamily: F.semibold }}>
                      {champion ? "🏆 " : ""}
                      {r.name}
                    </Text>
                    {r.teamName ? (
                      <Text variant="bodySmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant }}>
                        {r.teamName}
                      </Text>
                    ) : null}
                  </View>
                </View>
                {COLS.map((c) => (
                  <Text
                    key={c.key}
                    variant="bodyLarge"
                    style={[styles.num, c.key === "points" && { fontFamily: F.heavy, color: theme.colors.primary }]}
                  >
                    {c.key === "goalDifference" && r.goalDifference > 0 ? `+${r.goalDifference}` : String(r[c.key])}
                  </Text>
                ))}
                {form ? (
                  <View style={styles.form}>
                    <FormBadges outcomes={form[r.playerId] ?? []} size={18} />
                  </View>
                ) : null}
              </View>
              </FadeIn>
            );
          })}
        </View>
      </ScrollView>
      <Text variant="bodySmall" style={[styles.legend, styles.muted]}>
        P pontos · J jogos · V vitórias · E empates · D derrotas · GP gols pró · GC gols contra · SG saldo
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingVertical: 8, overflow: "hidden" },
  title: { paddingHorizontal: 16, paddingVertical: 8, fontFamily: F.displayBold },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: { paddingVertical: 6 },
  pos: { width: 40, alignItems: "center" },
  posBadge: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  name: { flex: 1, minWidth: 180 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  num: { width: 42, textAlign: "center", fontVariant: ["tabular-nums"] },
  form: { width: 130, paddingLeft: 12 },
  muted: { opacity: 0.7 },
  legend: { paddingHorizontal: 16, paddingTop: 8 },
});
