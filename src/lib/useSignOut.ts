import { useQueryClient } from "@tanstack/react-query";
import { useFeedback } from "@/providers/FeedbackProvider";
import { supabase } from "./supabase";

/** Sair da conta com confirmação; limpa o cache para não vazar dados para a próxima conta. */
export function useSignOut() {
  const { confirm, fail, toast } = useFeedback();
  const qc = useQueryClient();
  return async () => {
    const ok = await confirm({
      title: "Sair da conta?",
      message: "Você precisará entrar de novo para gerenciar seus torneios.",
      confirmLabel: "Sair",
      icon: "logout",
    });
    if (!ok) return;
    const { error } = await supabase.auth.signOut();
    if (error) return fail(error);
    qc.clear();
    toast("Até a próxima!", "info");
  };
}
