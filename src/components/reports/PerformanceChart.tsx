import { useState } from "react";
import { type LayoutChangeEvent, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import { Text, useTheme } from "react-native-paper";
import type { TournamentLine } from "@/lib/reports/career";
import { trophyGold } from "@/theme";
import { ReportSection } from "./common";

const short = (s: string) => (s.length > 10 ? `${s.slice(0, 9)}…` : s);

/** Aproveitamento (%) do jogador em cada torneio, em ordem cronológica, com a colocação no topo. */
export function PerformanceChart({ lines }: { lines: TournamentLine[] }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const data = lines
    .filter((l) => l.played > 0)
    .slice()
    .reverse()
    .slice(-12)
    .map((l) => {
      const champion = l.placement?.position === 1 && l.tournament.status === "finished";
      return {
        value: Math.round(l.winRate),
        label: short(l.tournament.name),
        frontColor: champion ? trophyGold : theme.colors.primary,
        topLabelComponent: () => (
          <Text variant="labelSmall" style={{ color: theme.colors.onSurface, marginBottom: 2 }}>
            {champion ? "🏆" : l.placement ? l.placement.label.replace(" (em disputa)", "") : ""}
          </Text>
        ),
      };
    });
  if (data.length < 2) return null;

  const chartWidth = Math.max(width - 64, 200);
  const barWidth = Math.max(Math.min(chartWidth / data.length - 14, 40), 14);
  return (
    <ReportSection title="Aproveitamento por torneio" icon="chart-bar" subtitle="Pontos ganhos ÷ possíveis em cada torneio, com a colocação">
      <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <BarChart
            data={data}
            width={chartWidth}
            height={180}
            barWidth={barWidth}
            spacing={12}
            maxValue={100}
            noOfSections={4}
            roundedTop
            yAxisThickness={0}
            yAxisLabelSuffix="%"
            xAxisColor={theme.colors.outlineVariant}
            yAxisTextStyle={{ color: theme.colors.onSurfaceVariant, fontSize: 11 }}
            xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant, fontSize: 10 }}
            rulesColor={theme.colors.outlineVariant}
            rulesType="solid"
            disableScroll
            isAnimated
          />
        ) : null}
      </View>
    </ReportSection>
  );
}
