/** Mensagem amigável a partir de erros do Supabase/Postgres. */
export function errorMessage(error: unknown): string {
  if (!error) return "Erro desconhecido.";
  const e = error as { message?: string; code?: string; status?: number };
  switch (e.code) {
    case "23503":
      return "Este registro está em uso e não pode ser excluído.";
    case "23505":
      return "Já existe um registro com esses dados.";
    case "42501":
      return e.message && !e.message.startsWith("new row") && !e.message.startsWith("permission")
        ? e.message
        : "Você não tem permissão para esta ação.";
    case "PGRST116":
      return "Registro não encontrado.";
  }
  const msg = e.message ?? String(error);
  if (/Invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/Email not confirmed/i.test(msg)) return "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).";
  if (/User already registered/i.test(msg)) return "Já existe uma conta com este e-mail.";
  if (/Password should be at least/i.test(msg)) return "A senha precisa ter pelo menos 6 caracteres.";
  if (/rate limit/i.test(msg)) return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  if (/Failed to fetch|Network request failed/i.test(msg)) return "Sem conexão com o servidor. Verifique sua internet.";
  return msg;
}
