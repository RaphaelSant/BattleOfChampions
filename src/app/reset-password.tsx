import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button, HelperText, Text } from "react-native-paper";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import { FormField } from "@/components/FormField";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";

const schema = z
  .object({
    password: z.string().min(8, "Use pelo menos 8 caracteres."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "As senhas não conferem.", path: ["confirm"] });
type Values = z.infer<typeof schema>;

export default function ResetPassword() {
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { session, clearRecovering } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  // No app (deep link) o código chega como parâmetro; no web o cliente já faz a troca sozinho.
  useEffect(() => {
    if (code && !session) {
      supabase.auth.exchangeCodeForSession(code).then(({ error: e }) => {
        if (e) setError(errorMessage(e));
      });
    }
  }, [code, session]);

  const onSubmit = async (v: Values) => {
    setError(null);
    const { error: e } = await supabase.auth.updateUser({ password: v.password });
    if (e) return setError(errorMessage(e));
    clearRecovering();
    router.replace("/");
  };

  if (!session) {
    return (
      <AuthShell title="Nova senha">
        <Text variant="bodyLarge">{error ?? "Validando o link de recuperação…"}</Text>
        <Button onPress={() => router.replace("/login")}>Voltar para o login</Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Nova senha" subtitle="Escolha uma nova senha para sua conta.">
      <FormField control={control} name="password" label="Nova senha" secureTextEntry autoComplete="new-password" />
      <FormField
        control={control}
        name="confirm"
        label="Confirmar nova senha"
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={() => void handleSubmit(onSubmit)()}
      />
      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : null}
      <Button mode="contained" onPress={() => void handleSubmit(onSubmit)()} loading={formState.isSubmitting}>
        Salvar nova senha
      </Button>
    </AuthShell>
  );
}
