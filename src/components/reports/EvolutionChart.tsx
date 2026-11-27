import { useState } from "react";
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { SegmentedButtons, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import { haptic } from "@/lib/haptics";
import type { Evolution } from "@/lib/reports/tournament";
import type { PlayerLookup } from "../MatchCard";
import { ReportSection, SERIES_COLORS } from "./common";

type Mode = "points" | "position";

/** Pontos acumulados ou posição na tabela, rodada a rodada, por jogador. */
export function EvolutionChart({
  evolutions,
  players,
  roundLabel = (r) => `R${r + 1}`,
}: {
  evolutions: Evolution[];
  players: PlayerLookup;
  roundLabel?: (round: number) => string;
}) {
  const theme = useTheme();
  const [mode, setMode] = useState<Mode>("points");
  const [groupIdx, setGroupIdx] = useState(0);
  const [focus, setFocus] = useState<number | null>(null);
  const [width, setWidth] = useState(0);

  const ev = evolutions[Math.min(groupIdx, evolutions.length - 1)];
  if (!ev || ev.rounds.length < 2) return null;

  const n = ev.series.length;
  const colorOf = (i: number) => SERIES_COLORS[i % SERIES_COLORS.length];
  const maxPoints = Math.max(1, ...ev.series.flatMap((s) => s.points));
  const sections = mode === "position" ? Math.max(n - 1, 1) : 4;
  const maxValue = mode === "position" ? n : Math.ceil(maxPoints / sections) * sections;

  const dataSet = ev.series.map((s, i) => {
    const dim = focus !== null && focus !== s.playerId;
    return {
      // posição invertida: 1º no topo
      data: (mode === "points" ? s.points : s.positions.map((p) => n + 1 - p)).map((value) => ({ value })),
      color: dim ? colorOf(i) + "33" : colorOf(i),
      thickness: focus === s.playerId ? 4 : 2.5,
      dataPointsColor: dim ? colorOf(i) + "33" : colorOf(i),
      dataPointsRadius: focus === s.playerId ? 4 : 3,
      zIndex: focus === s.playerId ? 10 : 1,
    };
  });

  const yLabels =
    mode === "position"
      ? Array.from({ length: n }, (_, i) => `${n - i}º`)
      : undefined;

  const chartWidth = Math.max(width - 56, 220);
  // ocupa a largura toda; com muitas rodadas o mínimo de 28px mantém os pontos legíveis
  const spacing = Math.max((chartWidth - 24) / Math.max(ev.rounds.length - 1, 1), 28);

  return (
    <ReportSection
      title="Evolução rodada a rodada"
      icon="chart-line"
      subtitle={mode === "points" ? "Pontos acumulados ao fim de cada rodada" : "Posição na tabela ao fim de cada rodada"}
    >
      <View style={{ gap: 12 }}>
        <SegmentedButtons
          value={mode}
          onValueChange={(v) => setMode(v as Mode)}
          density="small"
          buttons={[
            { value: "points", label: "Pontos", icon: "numeric" },
            { value: "position", label: "Posição", icon: "podium" },
          ]}
        />
        {evolutions.length > 1 ? (
          <SegmentedButtons
            value={String(groupIdx)}
            onValueChange={(v) => {
              setGroupIdx(Number(v));
              setFocus(null);
            }}
            density="small"
            buttons={evolutions.map((e, i) => ({ value: String(i), label: `Grupo ${e.group}` }))}
          />
        ) : null}

        <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 ? (
            <LineChart
              key={`${mode}-${groupIdx}`}
              dataSet={dataSet}
              width={chartWidth}
              height={220}
              spacing={spacing}
              initialSpacing={12}
              endSpacing={12}
              maxValue={maxValue}
              mostNegativeValue={0}
              noOfSections={mode === "position" ? n : sections}
              stepValue={mode === "position" ? 1 : maxValue / sections}
              // de baixo para cima: valor 1 = último colocado ... valor n = 1º
              yAxisLabelTexts={yLabels ? ["", ...yLabels] : undefined}
              xAxisLabelTexts={ev.rounds.map(roundLabel)}
              yAxisThickness={0}
              xAxisColor={theme.colors.outlineVariant}
              rulesColor={theme.colors.outlineVariant}
              rulesType="solid"
              yAxisTextStyle={{ color: theme.colors.onSurfaceVariant, fontSize: 11 }}
              xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant, fontSize: 10 }}
              disableScroll
              isAnimated
              animationDuration={700}
            />
          ) : null}
        </View>

        <View style={styles.legend} accessibilityLabel="Legenda: toque em um jogador para destacá-lo">
          {ev.series.map((s, i) => {
            const active = focus === s.playerId;
            const last = mode === "points" ? s.points[s.points.length - 1] : `${s.positions[s.positions.length - 1]}º`;
            return (
              <Pressable
                key={s.playerId}
                onPress={() => {
                  haptic.select();
                  setFocus(active ? null : s.playerId);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ hovered }: { hovered?: boolean }) => [
                  styles.legendItem,
                  {
                    borderColor: active ? colorOf(i) : theme.colors.outlineVariant,
                    backgroundColor: active || hovered ? theme.colors.surfaceVariant : "transparent",
                    opacity: focus !== null && !active ? 0.55 : 1,
                  },
                ]}
              >
                <View style={[styles.swatch, { backgroundColor: colorOf(i) }]} />
                <Text variant="labelMedium" numberOfLines={1} style={{ fontFamily: F.semibold, maxWidth: 120 }}>
                  {players[s.playerId]?.name ?? "?"}
                </Text>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {last}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ReportSection>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  swatch: { width: 10, height: 10, borderRadius: 5 },
});
