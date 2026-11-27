import { StyleSheet, View } from "react-native";
import { IconButton, Text, useTheme } from "react-native-paper";

/** Placar com botões grandes de +/−, confortável para o toque. */
export function ScoreStepper({
  value,
  onChange,
  label,
  max = 99,
  compact = false,
}: {
  value: number;
  onChange: (v: number) => void;
  label?: string;
  max?: number;
  compact?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="labelLarge" numberOfLines={2} style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View style={styles.row}>
        <IconButton
          icon="minus"
          mode="contained-tonal"
          size={compact ? 18 : 22}
          disabled={value <= 0}
          onPress={() => onChange(Math.max(0, value - 1))}
          accessibilityLabel={`Diminuir ${label ?? "placar"}`}
        />
        <Text
          variant={compact ? "headlineSmall" : "displaySmall"}
          style={[styles.value, { color: theme.colors.onSurface }]}
          accessibilityLabel={`${label ?? "Placar"}: ${value}`}
        >
          {value}
        </Text>
        <IconButton
          icon="plus"
          mode="contained"
          size={compact ? 18 : 22}
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + 1))}
          accessibilityLabel={`Aumentar ${label ?? "placar"}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", flex: 1, gap: 4 },
  label: { textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center" },
  value: { minWidth: 56, textAlign: "center", fontVariant: ["tabular-nums"], fontWeight: "700" },
});
