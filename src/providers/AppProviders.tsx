import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { createContext, type PropsWithChildren, useContext, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { PaperProvider } from "react-native-paper";
import { F } from "@/fonts";
import { loadThemePreference, saveThemePreference, type ThemePreference } from "@/lib/preferences";
import { darkTheme, lightTheme } from "@/theme";
import { AuthProvider } from "./AuthProvider";
import { FeedbackProvider } from "./FeedbackProvider";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

const ThemePrefContext = createContext<{ preference: ThemePreference; setPreference: (p: ThemePreference) => void }>({
  preference: "system",
  setPreference: () => {},
});

export const useThemePreference = () => useContext(ThemePrefContext);

export function AppProviders({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [preference, setPref] = useState<ThemePreference>(loadThemePreference);
  const dark = preference === "system" ? system === "dark" : preference === "dark";
  const paper = dark ? darkTheme : lightTheme;

  const navTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: paper.colors.primary,
        background: paper.colors.background,
        card: paper.colors.surface,
        text: paper.colors.onSurface,
        border: paper.colors.outlineVariant,
      },
      // cabeçalhos e abas com a mesma tipografia do app
      fonts: {
        regular: { fontFamily: F.regular, fontWeight: "400" as const },
        medium: { fontFamily: F.semibold, fontWeight: "400" as const },
        bold: { fontFamily: F.displayBold, fontWeight: "400" as const },
        heavy: { fontFamily: F.heavy, fontWeight: "400" as const },
      },
    };
  }, [dark, paper]);

  const setPreference = (p: ThemePreference) => {
    setPref(p);
    saveThemePreference(p);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemePrefContext.Provider value={{ preference, setPreference }}>
        <PaperProvider
          theme={paper}
          settings={{ icon: (props) => <MaterialCommunityIcons {...(props as any)} /> }}
        >
          <ThemeProvider value={navTheme}>
            <AuthProvider>
              <FeedbackProvider>{children}</FeedbackProvider>
            </AuthProvider>
          </ThemeProvider>
        </PaperProvider>
      </ThemePrefContext.Provider>
    </QueryClientProvider>
  );
}
