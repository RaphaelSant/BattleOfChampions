import { Barlow_400Regular } from "@expo-google-fonts/barlow/400Regular";
import { Barlow_500Medium } from "@expo-google-fonts/barlow/500Medium";
import { Barlow_600SemiBold } from "@expo-google-fonts/barlow/600SemiBold";
import { Barlow_700Bold } from "@expo-google-fonts/barlow/700Bold";
import { BarlowCondensed_600SemiBold } from "@expo-google-fonts/barlow-condensed/600SemiBold";
import { BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed/700Bold";
import { BarlowCondensed_800ExtraBold } from "@expo-google-fonts/barlow-condensed/800ExtraBold";
import { configureFonts } from "react-native-paper";
import type { MD3Type } from "react-native-paper/lib/typescript/types";

/**
 * Tipografia: Barlow no texto corrido e Barlow Condensed (estilo placar
 * esportivo) em títulos, números e placares.
 *
 * Cada peso é uma família própria; por isso usamos `F.*` (fontFamily) em
 * vez de fontWeight, que no Android não funciona com fontes customizadas.
 */
export const fontAssets = {
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
  Barlow_700Bold,
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
};

export const F = {
  regular: "Barlow_400Regular",
  medium: "Barlow_500Medium",
  semibold: "Barlow_600SemiBold",
  bold: "Barlow_700Bold",
  display: "BarlowCondensed_600SemiBold",
  displayBold: "BarlowCondensed_700Bold",
  heavy: "BarlowCondensed_800ExtraBold",
} as const;

const t = (fontFamily: string, fontSize: number, lineHeight: number, letterSpacing = 0): MD3Type => ({
  fontFamily,
  fontSize,
  lineHeight,
  letterSpacing,
  fontWeight: "400",
});

export const paperFonts = configureFonts({
  config: {
    displayLarge: t(F.heavy, 57, 60, -0.5),
    displayMedium: t(F.heavy, 45, 50),
    displaySmall: t(F.heavy, 36, 42),
    headlineLarge: t(F.heavy, 34, 40),
    headlineMedium: t(F.heavy, 30, 36),
    headlineSmall: t(F.displayBold, 26, 32),
    titleLarge: t(F.displayBold, 23, 28),
    titleMedium: t(F.displayBold, 18, 24, 0.15),
    titleSmall: t(F.display, 15, 20, 0.2),
    labelLarge: t(F.semibold, 14, 20, 0.1),
    labelMedium: t(F.semibold, 12, 16, 0.4),
    labelSmall: t(F.semibold, 11, 16, 0.5),
    bodyLarge: t(F.regular, 16, 24, 0.15),
    bodyMedium: t(F.regular, 14, 20, 0.2),
    bodySmall: t(F.regular, 12, 16, 0.3),
  },
});
