import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Tabs } from "expo-router/tabs";
import { Image, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { AccountMenu } from "@/components/AccountMenu";
import { LOGO, NAV_ITEMS } from "@/components/Sidebar";
import { F } from "@/fonts";
import { haptic } from "@/lib/haptics";
import { useIsWide } from "@/lib/useIsWide";

// mesma ordem de NAV_ITEMS (src/components/Sidebar.tsx)
const ROUTES = ["index", "players", "stats", "profile"] as const;

export default function TabsLayout() {
  const theme = useTheme();
  const wide = useIsWide();

  return (
    <Tabs
      screenListeners={{ tabPress: () => haptic.select() }}
      screenOptions={{
        // no desktop a navegação fica na barra lateral (src/components/Sidebar)
        headerShown: !wide,
        tabBarStyle: wide
          ? { display: "none" }
          : { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outlineVariant },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarLabelStyle: { fontFamily: F.semibold, fontSize: 12 },
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: { fontFamily: F.heavy },
        headerShadowVisible: false,
        headerRight: () => <AccountMenu />,
        sceneStyle: { backgroundColor: theme.colors.background },
      }}
    >
      {ROUTES.map((name, i) => {
        const item = NAV_ITEMS[i];
        return (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title: item.label,
              headerTitle: name === "index" ? () => <BrandTitle /> : item.label,
              tabBarIcon: ({ color, size, focused }) => (
                <MaterialCommunityIcons name={focused ? item.activeIcon : item.icon} color={color as string} size={size} />
              ),
            }}
          />
        );
      })}
    </Tabs>
  );
}

/** Logo + nome no cabeçalho da tela inicial (celular). */
function BrandTitle() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Image source={LOGO} style={{ width: 34, height: 34 }} accessibilityIgnoresInvertColors />
      <Text style={{ fontFamily: F.heavy, fontSize: 19, color: theme.colors.onSurface }}>Battle of Champions</Text>
    </View>
  );
}
