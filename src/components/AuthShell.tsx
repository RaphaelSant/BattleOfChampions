import { LinearGradient } from "expo-linear-gradient";
import type { PropsWithChildren } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Surface, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";

/** Moldura das telas de login/cadastro: gramado em degradê + cartão central. */
export function AuthShell({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) {
  const theme = useTheme();
  return (
    <LinearGradient
      colors={theme.dark ? ["#06140C", "#0E2A1A", "#0E1511"] : ["#0B3D2E", "#1B7A43", "#2E9E5B"]}
      style={styles.flex}
    >
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Image source={require("../../assets/images/logo.png")} style={styles.logo} resizeMode="contain" />
            <Text variant="headlineMedium" style={styles.brandText}>
              Battle of Champions
            </Text>
            <Text variant="bodyMedium" style={styles.brandSub}>
              Organize campeonatos com os amigos
            </Text>
          </View>
          <Surface elevation={3} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Text variant="titleLarge" style={{ fontFamily: F.heavy }}>
              {title}
            </Text>
            {subtitle ? (
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {subtitle}
              </Text>
            ) : null}
            <View style={{ gap: 12, marginTop: 8 }}>{children}</View>
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 20, gap: 24 },
  brand: { alignItems: "center", gap: 4 },
  logo: { width: 96, height: 96 },
  brandText: { color: "#FFFFFF", fontFamily: F.heavy, textAlign: "center" },
  brandSub: { color: "#D7F5E1", textAlign: "center" },
  card: { width: "100%", maxWidth: 420, borderRadius: 24, padding: 24, gap: 4 },
});
