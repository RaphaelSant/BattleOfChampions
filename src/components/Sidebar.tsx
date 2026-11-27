import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { type Href, usePathname, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";
import { useProfile } from "@/api/members";
import { F } from "@/fonts";
import { useSignOut } from "@/lib/useSignOut";
import { useAuth } from "@/providers/AuthProvider";
import { PlayerAvatar } from "./PlayerAvatar";

export const LOGO = require("../../assets/images/logo.png");

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

interface NavItem {
  href: Href;
  label: string;
  icon: IconName;
  activeIcon: IconName;
  /** a rota pertence a esta seção? */
  match: (path: string) => boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Torneios",
    icon: "trophy-outline",
    activeIcon: "trophy",
    match: (p) => p === "/" || p.startsWith("/tournaments"),
  },
  {
    href: "/players",
    label: "Elenco",
    icon: "account-group-outline",
    activeIcon: "account-group",
    match: (p) => p.startsWith("/players"),
  },
  {
    href: "/stats",
    label: "Estatísticas",
    icon: "chart-line",
    activeIcon: "chart-line",
    match: (p) => p.startsWith("/stats"),
  },
  {
    href: "/profile",
    label: "Perfil",
    icon: "account-circle-outline",
    activeIcon: "account-circle",
    match: (p) => p.startsWith("/profile"),
  },
];

/**
 * Navegação lateral fixa para telas largas. Fica visível também dentro de
 * torneios e jogadores, para nunca "perder" o menu.
 */
export function Sidebar() {
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useAuth();
  const profile = useProfile();
  const signOut = useSignOut();
  const name = profile.data?.display_name ?? "";

  // Ir para uma seção fecha as telas abertas por cima (torneio, jogador...) em vez de empilhar.
  // Se houver um formulário com alterações, a tela pede confirmação antes de sair.
  const goTo = (href: Href) => (router.canDismiss() ? router.dismissTo(href) : router.navigate(href));

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.surface, borderRightColor: theme.colors.outlineVariant }]}>
      <Pressable
        onPress={() => goTo("/")}
        accessibilityRole="link"
        accessibilityLabel="Battle of Champions, ir para o início"
        style={styles.brand}
      >
        <Image source={LOGO} style={styles.brandLogo} accessibilityIgnoresInvertColors />
        <View>
          <Text style={[styles.brandTitle, { color: theme.colors.onSurface }]}>Battle of</Text>
          <Text style={[styles.brandTitle, { color: theme.colors.primary }]}>Champions</Text>
        </View>
      </Pressable>

      <Button
        mode="contained"
        icon="plus"
        onPress={() => (pathname === "/tournaments/new" ? undefined : router.push("/tournaments/new"))}
        style={styles.cta}
        contentStyle={{ height: 44 }}
        labelStyle={{ fontFamily: F.bold }}
      >
        Novo torneio
      </Button>

      <View style={styles.nav} accessibilityRole="menu">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <Pressable
              key={item.label}
              onPress={() => goTo(item.href)}
              accessibilityRole="link"
              accessibilityState={{ selected: active }}
              style={({ hovered }: { hovered?: boolean }) => [
                styles.item,
                {
                  backgroundColor: active
                    ? theme.colors.secondaryContainer
                    : hovered
                      ? theme.colors.surfaceVariant
                      : "transparent",
                },
              ]}
            >
              <MaterialCommunityIcons
                name={active ? item.activeIcon : item.icon}
                size={22}
                color={active ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.itemLabel,
                  {
                    color: active ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant,
                    fontFamily: active ? F.bold : F.semibold,
                  },
                ]}
              >
                {item.label}
              </Text>
              {active ? <View style={[styles.activeDot, { backgroundColor: theme.colors.primary }]} /> : null}
            </Pressable>
          );
        })}
      </View>

      <View style={{ flex: 1 }} />

      <View style={[styles.account, { borderTopColor: theme.colors.outlineVariant }]}>
        <Pressable
          onPress={() => goTo("/profile")}
          accessibilityRole="link"
          accessibilityLabel="Abrir meu perfil"
          style={({ hovered }: { hovered?: boolean }) => [
            styles.accountInfo,
            { backgroundColor: hovered ? theme.colors.surfaceVariant : "transparent" },
          ]}
        >
          <PlayerAvatar name={name || "?"} uri={profile.data?.avatar_url} size={38} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.bold, color: theme.colors.onSurface }}>
              {name}
            </Text>
            <Text numberOfLines={1} variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {session?.user.email}
            </Text>
          </View>
        </Pressable>
        <IconButton icon="logout" accessibilityLabel="Sair da conta" iconColor={theme.colors.error} onPress={() => void signOut()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: 248, borderRightWidth: StyleSheet.hairlineWidth, paddingTop: 20, paddingBottom: 12 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, marginBottom: 20 },
  brandLogo: { width: 48, height: 48 },
  brandTitle: { fontFamily: F.heavy, fontSize: 17, lineHeight: 18, textTransform: "uppercase", letterSpacing: 0.5 },
  cta: { marginHorizontal: 16, marginBottom: 16, borderRadius: 14 },
  nav: { gap: 4, paddingHorizontal: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, height: 48, borderRadius: 14 },
  itemLabel: { fontSize: 15, flex: 1 },
  activeDot: { width: 6, height: 6, borderRadius: 3 },
  account: { flexDirection: "row", alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, paddingHorizontal: 8, gap: 2 },
  accountInfo: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, padding: 8, borderRadius: 14, minWidth: 0 },
});
