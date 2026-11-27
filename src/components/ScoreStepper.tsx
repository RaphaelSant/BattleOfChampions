import { StyleSheet, View } from "react-native";
import { IconButton, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import { haptic } from "@/lib/haptics";
import { Bump } from "./motion";

/** Placar com botões grandes de +/−, vibração e número que "pula" a cada gol. */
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
  const change = (v: number) => {
    haptic.select();
    onChange(v);
  };
  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="titleSmall" numberOfLines={2} style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View style={styles.row}>
        <IconButton
          icon="minus"
          mode="contained-tonal"
          size={compact ? 18 : 22}
          disabled={value <= 0}
          onPress={() => change(Math.max(0, value - 1))}
          accessibilityLabel={`Diminuir ${label ?? "placar"}`}
        />
        <Bump value={value}>
          <Text
            style={[
              styles.value,
              { color: theme.colors.onSurface, fontSize: compact ? 30 : 48, lineHeight: compact ? 34 : 54 },
            ]}
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${label ?? "Placar"}: ${value}`}
          >
            {value}
          </Text>
        </Bump>
        <IconButton
          icon="plus"
          mode="contained"
          size={compact ? 18 : 22}
          disabled={value >= max}
          onPress={() => change(Math.min(max, value + 1))}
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
  value: { minWidth: 60, textAlign: "center", fontVariant: ["tabular-nums"], fontFamily: F.heavy },
});
