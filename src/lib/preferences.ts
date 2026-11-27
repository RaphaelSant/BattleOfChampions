import "./storage";

export type ThemePreference = "system" | "light" | "dark";
const KEY = "boc.theme";

export function loadThemePreference(): ThemePreference {
  try {
    const v = globalThis.localStorage?.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function saveThemePreference(value: ThemePreference) {
  try {
    globalThis.localStorage?.setItem(KEY, value);
  } catch {
    // sem armazenamento disponível: mantém só em memória
  }
}
