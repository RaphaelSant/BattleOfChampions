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
  /** barra fixa no rodapé (ex.: ações de um formulário), sempre visível */
  footer?: ReactNode;
  /** conteúdo antes da barra fixa (`sticky`), rola normalmente */
  top?: ReactNode;
  /** barra que gruda no topo ao rolar (ex.: abas de uma tela) */
  sticky?: ReactNode;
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
  footer,
  top,
  sticky,
  edges = ["bottom", "left", "right"],
  contentStyle,
  maxWidth = CONTENT_MAX_WIDTH,
}: PropsWithChildren<ScreenProps>) {
  const theme = useTheme();
  const inner = (
    <View style={[styles.content, { maxWidth }, sticky ? styles.afterSticky : null, contentStyle]}>{children}</View>
  );
  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          stickyHeaderIndices={sticky ? [1] : undefined}
          refreshControl={
            onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
          }
        >
          {sticky ? <View style={[styles.content, styles.beforeSticky, { maxWidth }]}>{top}</View> : null}
          {sticky ? (
            <View style={[styles.sticky, { backgroundColor: theme.colors.background }]}>
              <View style={[styles.stickyInner, { maxWidth }]}>{sticky}</View>
            </View>
          ) : null}
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.scroll]}>{inner}</View>
      )}
      {footer ? (
        <View style={[styles.footer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outlineVariant }]}>
          <View style={[styles.footerInner, { maxWidth }]}>{footer}</View>
        </View>
      ) : null}
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // sem alignItems: o wrapper do cabeçalho fixo (web) precisa ocupar a largura toda
  scroll: { flexGrow: 1, paddingBottom: 96 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, alignItems: "center" },
  footerInner: { width: "100%", paddingHorizontal: 16, paddingVertical: 10 },
  beforeSticky: { flexGrow: 0, paddingBottom: 8 },
  sticky: { width: "100%", zIndex: 2 },
  stickyInner: { width: "100%", alignSelf: "center", paddingHorizontal: 16, paddingVertical: 8 },
  afterSticky: { paddingTop: 8 },
  content: { width: "100%", alignSelf: "center", padding: 16, gap: 16, flexGrow: 1 },
});
