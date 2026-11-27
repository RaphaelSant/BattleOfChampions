import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { View } from "react-native";
import { Button, HelperText, TextInput } from "react-native-paper";
import { z } from "zod";
import { AuthShell } from "@/components/AuthShell";
import { FormField } from "@/components/FormField";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

const schema = z.object({
  email: z.email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe a senha."),
});
type Values = z.infer<typeof schema>;

export default function Login() {
  const router = useRouter();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const { control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (v: Values) => {
    setError(null);
    const { error: e } = await supabase.auth.signInWithPassword({ email: v.email.trim(), password: v.password });
    if (e) return setError(errorMessage(e));
    if (redirect?.startsWith("/")) router.replace(redirect as never);
  };

  return (
    <AuthShell title="Entrar" subtitle="Acesse seus torneios e seu elenco.">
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
        secureTextEntry={!showPassword}
        autoComplete="current-password"
        onSubmitEditing={() => void handleSubmit(onSubmit)()}
        left={<TextInput.Icon icon="lock-outline" />}
        right={<TextInput.Icon icon={showPassword ? "eye-off" : "eye"} onPress={() => setShowPassword((s) => !s)} />}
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
        Entrar
      </Button>
      <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap" }}>
        <Link href="/forgot-password" asChild>
          <Button compact>Esqueci a senha</Button>
        </Link>
        <Link href={{ pathname: "/signup", params: redirect ? { redirect } : {} }} asChild>
          <Button compact>Criar conta</Button>
        </Link>
      </View>
    </AuthShell>
  );
}
