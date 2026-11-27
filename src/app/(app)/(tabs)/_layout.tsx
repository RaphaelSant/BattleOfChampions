import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Tabs } from "expo-router/tabs";
import { useWindowDimensions } from "react-native";
import { useTheme } from "react-native-paper";
import { AccountMenu } from "@/components/AccountMenu";
import { WIDE_BREAKPOINT } from "@/theme";
import { F } from "@/fonts";

export default function TabsLayout() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;

  return (
    <Tabs
      screenOptions={{
        tabBarPosition: wide ? "left" : "bottom",
        tabBarVariant: wide ? "material" : "uikit",
        tabBarLabelPosition: wide ? "beside-icon" : "below-icon",
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarActiveBackgroundColor: wide ? theme.colors.secondaryContainer : undefined,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
          ...(wide ? { width: 220, paddingTop: 16 } : {}),
        },
        tabBarItemStyle: wide ? { borderRadius: 24, marginHorizontal: 12, marginVertical: 2, maxHeight: 52 } : undefined,
        tabBarLabelStyle: { fontFamily: F.semibold },
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: { fontFamily: F.heavy },
        headerShadowVisible: false,
        headerRight: () => <AccountMenu />,
        sceneStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Torneios",
          headerTitle: "Battle of Champions",
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="trophy-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="players"
        options={{
          title: "Elenco",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-group-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-circle-outline" color={color as string} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
