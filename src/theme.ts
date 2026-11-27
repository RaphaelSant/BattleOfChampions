import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";
import { paperFonts } from "./fonts";

// Verde-gramado da marca + dourado de troféu
const brand = {
  primary: "#1B7A43",
  primaryDark: "#5FD38D",
  gold: "#C9A227",
};

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 3,
  fonts: paperFonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: brand.primary,
    onPrimary: "#FFFFFF",
    primaryContainer: "#B6F2C9",
    onPrimaryContainer: "#00210E",
    secondary: "#4F6354",
    secondaryContainer: "#D2E8D5",
    onSecondaryContainer: "#0D1F13",
    tertiary: "#8A6D00",
    tertiaryContainer: "#FFE08A",
    onTertiaryContainer: "#2B2000",
    background: "#F5F8F4",
    surface: "#FFFFFF",
    surfaceVariant: "#DDE5DB",
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level1: "#F0F5EF",
      level2: "#E9F1E8",
      level3: "#E2EDE1",
    },
  },
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  roundness: 3,
  fonts: paperFonts,
  colors: {
    ...MD3DarkTheme.colors,
    primary: brand.primaryDark,
    onPrimary: "#003919",
    primaryContainer: "#005227",
    onPrimaryContainer: "#B6F2C9",
    secondary: "#B6CCB9",
    secondaryContainer: "#384B3D",
    onSecondaryContainer: "#D2E8D5",
    tertiary: "#E9C349",
    tertiaryContainer: "#5C4800",
    onTertiaryContainer: "#FFE08A",
    background: "#0E1511",
    surface: "#141C17",
    surfaceVariant: "#404942",
    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level1: "#18221B",
      level2: "#1C2820",
      level3: "#212E25",
    },
  },
};

export const trophyGold = brand.gold;

/** Cores semânticas para avisos e indicadores. */
export const feedbackColors = {
  success: { light: "#1B7A43", dark: "#5FD38D" },
  error: { light: "#B3261E", dark: "#F2B8B5" },
  info: { light: "#2B6CB0", dark: "#90CDF4" },
  warning: { light: "#8A6D00", dark: "#E9C349" },
};

/** Degradê do gramado usado em cabeçalhos e telas de login. */
export const pitchGradient = {
  light: ["#0B3D2E", "#1B7A43", "#2E9E5B"] as const,
  dark: ["#06140C", "#0E2A1A", "#13341F"] as const,
};

/** Largura a partir da qual o layout vira "desktop" (barra lateral, 2 colunas). */
export const WIDE_BREAKPOINT = 900;
export const CONTENT_MAX_WIDTH = 1120;
