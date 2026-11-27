import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, HelperText, Text, TextInput } from "react-native-paper";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import { FormField } from "@/components/FormField";
import { errorMessage } from "@/lib/errors";
import { appLink } from "@/lib/links";
import { supabase } from "@/lib/supabase";
import { F } from "@/fonts";

const schema = z
  .object({
    displayName: z.string().trim().min(2, "Informe seu nome.").max(60, "Máximo de 60 caracteres."),
    email: z.email("Informe um e-mail válido."),
    password: z.string().min(8, "Use pelo menos 8 caracteres."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "As senhas não conferem.", path: ["confirm"] });
type Values = z.infer<typeof schema>;

export default function Signup() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: "", email: "", password: "", confirm: "" },
  });

  const onSubmit = async (v: Values) => {
    setError(null);
    const { data, error: e } = await supabase.auth.signUp({
      email: v.email.trim(),
      password: v.password,
      options: {
        data: { display_name: v.displayName.trim() },
        emailRedirectTo: appLink(redirect?.startsWith("/") ? redirect : "/"),
      },
    });
    if (e) return setError(errorMessage(e));
    // sem sessão = confirmação de e-mail obrigatória
    if (!data.session) setSentTo(v.email.trim());
  };

  if (sentTo) {
    return (
      <AuthShell title="Confirme seu e-mail">
        <Text variant="bodyLarge">
          Enviamos um link de confirmação para <Text style={{ fontFamily: F.displayBold }}>{sentTo}</Text>. Abra o e-mail e
          toque no link para ativar sua conta.
        </Text>
        <Link href="/login" asChild>
          <Button mode="contained">Voltar para o login</Button>
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Criar conta" subtitle="Grátis. Monte seu elenco e crie quantos torneios quiser.">
      <FormField
        control={control}
        name="displayName"
        label="Seu nome"
        autoComplete="name"
        left={<TextInput.Icon icon="account-outline" />}
      />
      <FormField
        control={control}
        name="email"
        label="E-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        left={<TextInput.Icon icon="email-outline" />}
      />
      <FormField
        control={control}
        name="password"
        label="Senha"
        secureTextEntry
        autoComplete="new-password"
        left={<TextInput.Icon icon="lock-outline" />}
      />
      <FormField
        control={control}
        name="confirm"
        label="Confirmar senha"
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={() => void handleSubmit(onSubmit)()}
        left={<TextInput.Icon icon="lock-check-outline" />}
      />
      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : null}
      <Button
        mode="contained"
        onPress={() => void handleSubmit(onSubmit)()}
        loading={formState.isSubmitting}
        contentStyle={{ height: 48 }}
      >
        Criar conta
      </Button>
      <Link href={{ pathname: "/login", params: redirect ? { redirect } : {} }} asChild>
        <Button compact>Já tenho conta</Button>
      </Link>
    </AuthShell>
  );
}
