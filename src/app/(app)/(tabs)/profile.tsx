import { useState } from "react";
import { View } from "react-native";
import { Button, HelperText, List, SegmentedButtons, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useProfile, useUpdateProfile } from "@/api/members";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { Screen } from "@/components/Screen";
import { errorMessage } from "@/lib/errors";
import type { ThemePreference } from "@/lib/preferences";
import { supabase } from "@/lib/supabase";
import { useThemePreference } from "@/providers/AppProviders";
import { useAuth } from "@/providers/AuthProvider";
import { useFeedback } from "@/providers/FeedbackProvider";
import { F } from "@/fonts";

export default function ProfileScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const { toast, confirm, fail } = useFeedback();
  const { preference, setPreference } = useThemePreference();
  const profile = useProfile();
  const update = useUpdateProfile();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  const [syncedName, setSyncedName] = useState<string | undefined>();
  if (profile.data && profile.data.display_name !== syncedName) {
    setSyncedName(profile.data.display_name);
    setName(profile.data.display_name);
  }

  const saveName = () =>
    update.mutate(name, { onSuccess: () => toast("Nome atualizado."), onError: (e) => fail(e) });

  const savePassword = async () => {
    setPwdError(null);
    if (password.length < 8) return setPwdError("Use pelo menos 8 caracteres.");
    if (password !== confirmPwd) return setPwdError("As senhas não conferem.");
    setSavingPwd(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSavingPwd(false);
    if (error) return setPwdError(errorMessage(error));
    setPassword("");
    setConfirmPwd("");
    toast("Senha alterada com sucesso.");
  };

  const signOut = async () => {
    if (await confirm({ title: "Sair da conta?", confirmLabel: "Sair" })) await supabase.auth.signOut();
  };

  const card = { borderRadius: 16, padding: 16, gap: 12, backgroundColor: theme.colors.surface } as const;

  return (
    <Screen maxWidth={640}>
      <View style={{ alignItems: "center", gap: 8, paddingVertical: 8 }}>
        <PlayerAvatar name={profile.data?.display_name ?? "?"} size={72} />
        <Text variant="titleLarge" style={{ fontFamily: F.heavy }}>
          {profile.data?.display_name}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {session?.user.email}
        </Text>
      </View>

      <Surface elevation={1} style={card}>
        <Text variant="titleMedium" style={{ fontFamily: F.displayBold }}>
          Seu nome
        </Text>
        <TextInput mode="outlined" label="Nome de exibição" value={name} onChangeText={setName} maxLength={60} />
        <Button
          mode="contained-tonal"
          onPress={saveName}
          loading={update.isPending}
          disabled={!name.trim() || name.trim() === profile.data?.display_name}
          style={{ alignSelf: "flex-end" }}
        >
          Salvar
        </Button>
      </Surface>

      <Surface elevation={1} style={card}>
        <Text variant="titleMedium" style={{ fontFamily: F.displayBold }}>
          Aparência
        </Text>
        <SegmentedButtons
          value={preference}
          onValueChange={(v) => setPreference(v as ThemePreference)}
          buttons={[
            { value: "system", label: "Sistema", icon: "theme-light-dark" },
            { value: "light", label: "Claro", icon: "white-balance-sunny" },
            { value: "dark", label: "Escuro", icon: "weather-night" },
          ]}
        />
      </Surface>

      <Surface elevation={1} style={card}>
        <Text variant="titleMedium" style={{ fontFamily: F.displayBold }}>
          Alterar senha
        </Text>
        <TextInput mode="outlined" label="Nova senha" secureTextEntry value={password} onChangeText={setPassword} />
        <TextInput
          mode="outlined"
          label="Confirmar nova senha"
          secureTextEntry
          value={confirmPwd}
          onChangeText={setConfirmPwd}
        />
        {pwdError ? (
          <HelperText type="error" visible>
            {pwdError}
          </HelperText>
        ) : null}
        <Button
          mode="contained-tonal"
          onPress={savePassword}
          loading={savingPwd}
          disabled={!password}
          style={{ alignSelf: "flex-end" }}
        >
          Alterar senha
        </Button>
      </Surface>

      <Surface elevation={1} style={[card, { padding: 0 }]}>
        <List.Item
          title="Sair"
          titleStyle={{ color: theme.colors.error, fontFamily: F.semibold }}
          left={(p) => <List.Icon {...p} icon="logout" color={theme.colors.error} />}
          onPress={signOut}
        />
      </Surface>

      <Text variant="bodySmall" style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}>
        Battle of Champions 2.0 · © Santiago, Inc.
      </Text>
    </Screen>
  );
}
