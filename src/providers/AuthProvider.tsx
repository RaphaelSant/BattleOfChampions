import type { Session } from "@supabase/supabase-js";
import { createContext, type PropsWithChildren, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface AuthState {
  session: Session | null;
  userId: string | null;
  loading: boolean;
  /** true quando o usuário chegou por um link de recuperação de senha */
  recovering: boolean;
  clearRecovering: () => void;
}

const AuthContext = createContext<AuthState>({
  session: null,
  userId: null,
  loading: true,
  recovering: false,
  clearRecovering: () => {},
});

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_OUT") setRecovering(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        userId: session?.user.id ?? null,
        loading,
        recovering,
        clearRecovering: () => setRecovering(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
