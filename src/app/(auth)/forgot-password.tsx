import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, HelperText, Text, TextInput } from "react-native-paper";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import { FormField } from "@/components/FormField";
import { errorMessage } from "@/lib/errors";
import { appLink } from "@/lib/links";
import { supabase } from "@/lib/supabase";

const schema = z.object({ email: z.email("Informe um e-mail válido.") });
type Values = z.infer<typeof schema>;

export default function ForgotPassword() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (v: Values) => {
    setError(null);
    const { error: e } = await supabase.auth.resetPasswordForEmail(v.email.trim(), {
      redirectTo: appLink("/reset-password"),
    });
    if (e) return setError(errorMessage(e));
    setSent(true);
  };

  return (
    <AuthShell title="Recuperar senha" subtitle="Enviaremos um link para você criar uma nova senha.">
      {sent ? (
        <Text variant="bodyLarge">Se houver uma conta com esse e-mail, o link chegará em instantes.</Text>
      ) : (
        <>
          <FormField
            control={control}
            name="email"
            label="E-mail"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            onSubmitEditing={() => void handleSubmit(onSubmit)()}
            left={<TextInput.Icon icon="email-outline" />}
          />
          {error ? (
            <HelperText type="error" visible>
              {error}
            </HelperText>
          ) : null}
          <Button mode="contained" onPress={() => void handleSubmit(onSubmit)()} loading={formState.isSubmitting}>
            Enviar link
          </Button>
        </>
      )}
      <Link href="/login" asChild>
        <Button compact>Voltar para o login</Button>
      </Link>
    </AuthShell>
  );
}
