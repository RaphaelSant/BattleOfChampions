import { useState } from "react";
import { type LayoutChangeEvent, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import { Surface, Text, useTheme } from "react-native-paper";
import type { RankedRow } from "@/lib/standings";
import { F } from "@/fonts";

/** Pontos e saldo por jogador (barras horizontais lidas de cima para baixo). */
export function PointsChart({ rows }: { rows: RankedRow[] }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const top = rows.slice(0, 12);
  if (!top.length || top.every((r) => r.played === 0)) return null;

  const data = top.map((r) => ({
    value: r.points,
    label: r.name.length > 10 ? `${r.name.slice(0, 9)}…` : r.name,
    frontColor: theme.colors.primary,
    topLabelComponent: () => (
      <Text variant="labelSmall" style={{ color: theme.colors.onSurface, marginBottom: 2 }}>
        {r.points}
      </Text>
    ),
  }));

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const chartWidth = Math.max(width - 72, 200);
  const barWidth = Math.max(Math.min(chartWidth / top.length - 14, 42), 14);

  return (
    <Surface elevation={1} style={{ borderRadius: 16, padding: 16, backgroundColor: theme.colors.surface }}>
      <Text variant="titleMedium" style={{ fontFamily: F.displayBold, marginBottom: 12 }}>
        Pontos por jogador
      </Text>
      <View onLayout={onLayout}>
        {width > 0 ? (
          <BarChart
            data={data}
            width={chartWidth}
            height={200}
            barWidth={barWidth}
            spacing={12}
            roundedTop
            noOfSections={4}
            yAxisThickness={0}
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
    </Surface>
  );
}
