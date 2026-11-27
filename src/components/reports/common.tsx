import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps, PropsWithChildren, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Surface, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import type { Outcome } from "@/lib/reports/tournament";
import { feedbackColors } from "@/theme";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Paleta categórica para séries de gráficos (distinguível no claro e no escuro). */
export const SERIES_COLORS = [
  "#2E9E5B",
  "#3B82F6",
  "#E0A100",
  "#E4572E",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#A16207",
  "#64748B",
  "#84CC16",
  "#06B6D4",
  "#F43F5E",
];

export const formatNumber = (n: number, digits = 1) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: digits });

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "";

/** Cartão de seção dos relatórios: título, ícone, ações à direita e conteúdo. */
export function ReportSection({
  title,
  icon,
  subtitle,
  right,
  children,
  padded = true,
}: PropsWithChildren<{ title: string; icon?: IconName; subtitle?: string; right?: ReactNode; padded?: boolean }>) {
  const theme = useTheme();
  return (
    <Surface elevation={1} style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        {icon ? (
          <View style={[styles.icon, { backgroundColor: theme.colors.primaryContainer }]}>
            <MaterialCommunityIcons name={icon} size={18} color={theme.colors.onPrimaryContainer} />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.title, { color: theme.colors.onSurface }]}>{title}</Text>
          {subtitle ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      <View style={padded ? styles.body : null}>{children}</View>
    </Surface>
  );
}

const OUTCOME = {
  W: { label: "V", kind: "success", hint: "Vitória" },
  D: { label: "E", kind: "warning", hint: "Empate" },
  L: { label: "D", kind: "error", hint: "Derrota" },
} as const;

/** Bolinhas V/E/D (mais antigo → mais recente). */
export function FormBadges({ outcomes, size = 20 }: { outcomes: Outcome[]; size?: number }) {
  const theme = useTheme();
  if (!outcomes.length) return <Text style={{ color: theme.colors.onSurfaceVariant }}>—</Text>;
  return (
    <View
      style={styles.form}
      accessibilityLabel={`Últimos resultados: ${outcomes.map((o) => OUTCOME[o].hint).join(", ")}`}
    >
      {outcomes.map((o, i) => {
        const color = feedbackColors[OUTCOME[o].kind][theme.dark ? "dark" : "light"];
        return (
          <View
            key={i}
            style={[styles.dot, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}
          >
            <Text style={{ color: theme.dark ? "#10140F" : "#FFFFFF", fontFamily: F.heavy, fontSize: size * 0.5 }}>
              {OUTCOME[o].label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Número grande com rótulo (estatísticas resumidas). */
export function StatTile({
  label,
  value,
  icon,
  highlight,
  caption,
}: {
  label: string;
  value: string | number;
  icon?: IconName;
  highlight?: boolean;
  caption?: string;
}) {
  const theme = useTheme();
  const fg = highlight ? theme.colors.onTertiaryContainer : theme.colors.primary;
  return (
    <Surface
      elevation={1}
      style={[styles.tile, { backgroundColor: highlight ? theme.colors.tertiaryContainer : theme.colors.surface }]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.tileValue, { color: fg }]}>{value}</Text>
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
        {label}
      </Text>
      {caption ? (
        <Text variant="labelSmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant, opacity: 0.8 }}>
          {caption}
        </Text>
      ) : null}
    </Surface>
  );
}

export const tileGrid = { flexDirection: "row", flexWrap: "wrap", gap: 10 } as const;

const styles = StyleSheet.create({
  section: { borderRadius: 18, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
  icon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: F.displayBold, fontSize: 18 },
  body: { padding: 16, paddingTop: 10 },
  form: { flexDirection: "row", gap: 4 },
  dot: { alignItems: "center", justifyContent: "center" },
  tile: { borderRadius: 16, padding: 14, alignItems: "center", gap: 2, flexGrow: 1, flexBasis: 130 },
  tileValue: { fontFamily: F.heavy, fontSize: 28, lineHeight: 32 },
});
