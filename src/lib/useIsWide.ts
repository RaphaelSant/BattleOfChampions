import { useWindowDimensions } from "react-native";
import { WIDE_BREAKPOINT } from "@/theme";

/** Tela larga (desktop/tablet deitado): barra lateral fixa em vez de abas embaixo. */
export function useIsWide() {
  return useWindowDimensions().width >= WIDE_BREAKPOINT;
}
