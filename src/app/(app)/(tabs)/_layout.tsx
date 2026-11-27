import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Tabs } from "expo-router/tabs";
import { useTheme } from "react-native-paper";
import { AccountMenu } from "@/components/AccountMenu";
import { NAV_ITEMS } from "@/components/Sidebar";
import { F } from "@/fonts";
import { haptic } from "@/lib/haptics";
import { useIsWide } from "@/lib/useIsWide";

const ROUTES = ["index", "players", "profile"] as const;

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
              headerTitle: name === "index" ? "Battle of Champions" : item.label,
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
