import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Divider, Menu, Text, useTheme } from "react-native-paper";
import { useProfile } from "@/api/members";
import { F } from "@/fonts";
import { useSignOut } from "@/lib/useSignOut";
import { useAuth } from "@/providers/AuthProvider";
import { PlayerAvatar } from "./PlayerAvatar";

/** Foto do usuário no cabeçalho; abre um menu com perfil e "Sair". */
export function AccountMenu() {
  const theme = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const profile = useProfile();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const name = profile.data?.display_name ?? session?.user.email ?? "?";

  const go = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <Menu
      visible={open}
      onDismiss={() => setOpen(false)}
      anchorPosition="bottom"
      contentStyle={{ backgroundColor: theme.colors.surface, borderRadius: 16 }}
      anchor={
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Abrir menu da conta"
          style={({ hovered }: { hovered?: boolean }) => [
            styles.anchor,
            { borderColor: hovered || open ? theme.colors.primary : "transparent" },
          ]}
        >
          <PlayerAvatar name={name} uri={profile.data?.avatar_url} size={34} />
        </Pressable>
      }
    >
      <View style={styles.head}>
        <PlayerAvatar name={name} uri={profile.data?.avatar_url} size={44} />
        <View style={{ flexShrink: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 16 }}>
            {profile.data?.display_name}
          </Text>
          <Text numberOfLines={1} variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {session?.user.email}
          </Text>
        </View>
      </View>
      <Divider />
      <Menu.Item leadingIcon="account-circle-outline" title="Meu perfil" onPress={go(() => router.navigate("/profile"))} />
      <Menu.Item leadingIcon="account-group-outline" title="Meu elenco" onPress={go(() => router.navigate("/players"))} />
      <Divider />
      <Menu.Item
        leadingIcon="logout"
        title="Sair"
        titleStyle={{ color: theme.colors.error }}
        onPress={go(() => void signOut())}
      />
    </Menu>
  );
}

const styles = StyleSheet.create({
  anchor: { marginRight: 12, borderRadius: 999, borderWidth: 2, padding: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minWidth: 240 },
});
