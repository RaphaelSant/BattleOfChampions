import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SegmentedButtons, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import { type Format, FORMAT_LABELS } from "@/lib/domain";
import { haptic } from "@/lib/haptics";
import { type CareerRow, type Period, rankingRows, type TournamentSummary } from "@/lib/reports/career";
import { trophyGold } from "@/theme";
import { FadeIn } from "../motion";
import type { PlayerLookup } from "../MatchCard";
import { PlayerAvatar } from "../PlayerAvatar";
import { EmptyState } from "../States";
import { formatNumber, ReportSection } from "./common";

type SortKey = Exclude<keyof CareerRow, "playerId">;

const COLS: { key: SortKey; label: string; hint: string; width?: number; format?: (r: CareerRow) => string }[] = [
  { key: "titles", label: "🏆", hint: "Títulos" },
  { key: "vices", label: "Vice", hint: "Vice-campeonatos" },
  { key: "tournaments", label: "T", hint: "Torneios disputados" },
  { key: "played", label: "J", hint: "Jogos" },
  { key: "wins", label: "V", hint: "Vitórias" },
  { key: "draws", label: "E", hint: "Empates" },
  { key: "losses", label: "D", hint: "Derrotas" },
  { key: "goalsFor", label: "GP", hint: "Gols pró" },
  { key: "goalsAgainst", label: "GC", hint: "Gols contra" },
  { key: "goalDifference", label: "SG", hint: "Saldo", format: (r) => (r.goalDifference > 0 ? `+${r.goalDifference}` : String(r.goalDifference)) },
  { key: "winRate", label: "Aprov.", hint: "Aproveitamento (pontos ganhos / possíveis)", width: 64, format: (r) => `${Math.round(r.winRate)}%` },
  { key: "goalsPerGame", label: "Gols/J", hint: "Média de gols por jogo", width: 58, format: (r) => formatNumber(r.goalsPerGame, 2) },
];

/** "Menos é melhor" nessas colunas: a primeira ordenação é crescente. */
const ASC_FIRST: SortKey[] = ["losses", "goalsAgainst"];

export function CareerRanking({
  summaries,
  players,
  onOpenPlayer,
}: {
  summaries: TournamentSummary[];
  players: PlayerLookup;
  onOpenPlayer: (id: number) => void;
}) {
  const theme = useTheme();
  const [period, setPeriod] = useState<Period>("all");
  const [format, setFormat] = useState<Format | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey | "default"; asc: boolean }>({ key: "default", asc: false });

  const formats = useMemo(() => [...new Set(summaries.map((s) => s.format))], [summaries]);
  const rows = useMemo(() => {
    const base = rankingRows(summaries, { period, format }).filter((r) => r.tournaments > 0);
    if (sort.key === "default") return base;
    const k = sort.key;
    return [...base].sort((a, b) => (sort.asc ? a[k] - b[k] : b[k] - a[k]) || b.winRate - a.winRate);
  }, [summaries, period, format, sort]);

  const toggleSort = (key: SortKey) => {
    haptic.select();
    setSort((s) => (s.key === key ? { key, asc: !s.asc } : { key, asc: ASC_FIRST.includes(key) }));
  };

  return (
    <View style={{ gap: 12 }}>
      <SegmentedButtons
        value={period}
        onValueChange={(v) => setPeriod(v as Period)}
        density="small"
        buttons={[
          { value: "all", label: "Tudo" },
          { value: "12m", label: "12 meses" },
          { value: "year", label: String(new Date().getFullYear()) },
        ]}
      />
      {formats.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
          {(["all", ...formats] as const).map((f) => {
            const active = format === f;
            return (
              <Pressable
                key={f}
                onPress={() => setFormat(f)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.colors.secondaryContainer : "transparent",
                    borderColor: active ? theme.colors.secondaryContainer : theme.colors.outlineVariant,
                  },
                ]}
              >
                {active ? <MaterialCommunityIcons name="check" size={14} color={theme.colors.onSecondaryContainer} /> : null}
                <Text variant="labelLarge" style={{ color: active ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant }}>
                  {f === "all" ? "Todos os formatos" : FORMAT_LABELS[f]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <ReportSection
        title="Ranking do elenco"
        icon="podium"
        subtitle="Toque no cabeçalho para ordenar · toque no jogador para ver o perfil"
        padded={false}
      >
        {!rows.length ? (
          <EmptyState icon="filter-variant-remove" title="Nada neste filtro" description="Nenhum torneio no período/formato escolhido." />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
            <View style={{ flex: 1, minWidth: 820 }}>
              <View style={[styles.row, { borderBottomColor: theme.colors.outlineVariant }]}>
                <Text variant="labelMedium" style={[styles.pos, styles.muted]}>
                  #
                </Text>
                <Text variant="labelMedium" style={[styles.name, styles.muted]}>
                  Jogador
                </Text>
                {COLS.map((c) => {
                  const active = sort.key === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => toggleSort(c.key)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ordenar por ${c.hint}`}
                      style={[styles.head, { width: c.width ?? 44 }]}
                    >
                      <Text
                        variant="labelMedium"
                        style={{ color: active ? theme.colors.primary : theme.colors.onSurfaceVariant, fontFamily: active ? F.bold : undefined }}
                      >
                        {c.label}
                      </Text>
                      {active ? (
                        <MaterialCommunityIcons name={sort.asc ? "arrow-up" : "arrow-down"} size={12} color={theme.colors.primary} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
              {rows.map((r, i) => {
                const p = players[r.playerId];
                return (
                  <FadeIn key={r.playerId} index={i}>
                    <Pressable
                      onPress={() => onOpenPlayer(r.playerId)}
                      accessibilityRole="link"
                      accessibilityLabel={`Abrir ${p?.name ?? "jogador"}`}
                      style={({ hovered }: { hovered?: boolean }) => [
                        styles.row,
                        { borderBottomColor: theme.colors.outlineVariant },
                        hovered && { backgroundColor: theme.colors.surfaceVariant },
                      ]}
                    >
                      <View style={styles.pos}>
                        <Text style={{ fontFamily: F.heavy, color: i === 0 ? trophyGold : theme.colors.onSurface }}>{i + 1}</Text>
                      </View>
                      <View style={[styles.name, styles.nameRow]}>
                        <PlayerAvatar name={p?.name ?? "?"} uri={p?.avatar_url} size={30} />
                        <Text numberOfLines={1} style={{ fontFamily: F.semibold, flex: 1 }}>
                          {p?.name ?? "?"}
                        </Text>
                      </View>
                      {COLS.map((c) => (
                        <Text
                          key={c.key}
                          variant="bodyLarge"
                          style={[
                            styles.num,
                            { width: c.width ?? 44 },
                            sort.key === c.key && { fontFamily: F.heavy, color: theme.colors.primary },
                            c.key === "titles" && r.titles > 0 && { fontFamily: F.heavy, color: trophyGold },
                          ]}
                        >
                          {c.format ? c.format(r) : String(r[c.key])}
                        </Text>
                      ))}
                    </Pressable>
                  </FadeIn>
                );
              })}
            </View>
          </ScrollView>
        )}
        <Text variant="bodySmall" style={[styles.legend, styles.muted]}>
          🏆 títulos · T torneios · J jogos · V/E/D · GP/GC gols pró/contra · SG saldo · Aprov. pontos ganhos ÷ possíveis
        </Text>
      </ReportSection>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, height: 32, borderRadius: 8, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2, paddingVertical: 4 },
  pos: { width: 32, alignItems: "center" },
  name: { flex: 1, minWidth: 170 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  num: { textAlign: "center", fontVariant: ["tabular-nums"] },
  muted: { opacity: 0.7 },
  legend: { paddingHorizontal: 16, paddingVertical: 10 },
});
