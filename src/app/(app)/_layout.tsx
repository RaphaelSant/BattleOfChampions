import { Stack } from "expo-router";
import { View } from "react-native";
import { useTheme } from "react-native-paper";
import { Sidebar } from "@/components/Sidebar";
import { F } from "@/fonts";
import { useIsWide } from "@/lib/useIsWide";

// Ao abrir um link direto (ex.: /tournaments/4), "voltar" leva para as abas, e não para fora do app.
export const unstable_settings = { initialRouteName: "(tabs)" };

export default function AppLayout() {
  const theme = useTheme();
  const wide = useIsWide();

  const stack = (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: { fontFamily: F.displayBold },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
        headerBackButtonDisplayMode: "minimal",
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="tournaments/new" options={{ title: "Novo torneio" }} />
      <Stack.Screen name="tournaments/[id]" options={{ title: "Torneio" }} />
      <Stack.Screen name="players/[id]" options={{ title: "Jogador" }} />
    </Stack>
  );

  // Telas largas: menu lateral fixo em todas as telas logadas (inclusive dentro de torneios).
  // A árvore é sempre a mesma para não perder o histórico ao redimensionar a janela.
  return (
    <View style={{ flex: 1, flexDirection: "row", backgroundColor: theme.colors.background }}>
      {wide ? <Sidebar /> : null}
      <View style={{ flex: 1 }}>{stack}</View>
    </View>
  );
}
