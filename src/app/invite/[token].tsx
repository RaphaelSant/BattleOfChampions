import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Button, HelperText, Text } from "react-native-paper";
import { useAcceptInvite } from "@/api/members";
import { AuthShell } from "@/components/AuthShell";
import { errorMessage } from "@/lib/errors";
import { useAuth } from "@/providers/AuthProvider";

export default function InviteScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token: string }>();
  const { session } = useAuth();
  const accept = useAcceptInvite();
  const [error, setError] = useState<string | null>(null);
  const redirect = `/invite/${token}`;

  if (!session) {
    return (
      <AuthShell title="Você foi convidado!" subtitle="Entre ou crie uma conta grátis para ajudar a organizar o torneio.">
        <Link href={{ pathname: "/login", params: { redirect } }} asChild>
          <Button mode="contained">Entrar</Button>
        </Link>
        <Link href={{ pathname: "/signup", params: { redirect } }} asChild>
          <Button mode="outlined">Criar conta</Button>
        </Link>
      </AuthShell>
    );
  }

  const onAccept = async () => {
    setError(null);
    try {
      const tid = await accept.mutateAsync(token);
      router.replace(`/tournaments/${tid}`);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <AuthShell title="Convite para torneio" subtitle="Aceite para ver o torneio e ajudar na organização.">
      <Text variant="bodyMedium">Você entrará com a conta {session.user.email}.</Text>
      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : null}
      <Button mode="contained" icon="check" onPress={onAccept} loading={accept.isPending}>
        Aceitar convite
      </Button>
      <Button onPress={() => router.replace("/")}>Agora não</Button>
    </AuthShell>
  );
}
