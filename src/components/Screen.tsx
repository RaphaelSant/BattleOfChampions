import type { PropsWithChildren, ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { useTheme } from "react-native-paper";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { CONTENT_MAX_WIDTH } from "@/theme";

interface ScreenProps {
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** conteúdo fixo sobre a tela (ex.: FAB) */
  overlay?: ReactNode;
  edges?: Edge[];
  contentStyle?: ViewStyle;
  maxWidth?: number;
}

/** Container padrão: fundo do tema, largura máxima centralizada e rolagem. */
export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  overlay,
  edges = ["bottom", "left", "right"],
  contentStyle,
  maxWidth = CONTENT_MAX_WIDTH,
}: PropsWithChildren<ScreenProps>) {
  const theme = useTheme();
  const inner = <View style={[styles.content, { maxWidth }, contentStyle]}>{children}</View>;
  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
          }
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.scroll]}>{inner}</View>
      )}
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: "center", paddingBottom: 96 },
  content: { width: "100%", padding: 16, gap: 16, flexGrow: 1 },
});
