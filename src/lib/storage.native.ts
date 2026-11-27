// No mobile o expo-sqlite fornece um localStorage persistente (sessão do Supabase,
// preferências). No web o navegador já tem localStorage.
import "expo-sqlite/localStorage/install";
