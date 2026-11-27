import { Stack } from "expo-router";
import { useTheme } from "react-native-paper";

export default function AppLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="tournaments/new" options={{ title: "Novo torneio" }} />
      <Stack.Screen name="tournaments/[id]" options={{ title: "Torneio" }} />
      <Stack.Screen name="players/[id]" options={{ title: "Jogador" }} />
    </Stack>
  );
}
