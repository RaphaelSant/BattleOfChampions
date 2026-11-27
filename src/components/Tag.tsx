import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

/**
 * Etiqueta somente visual (não é botão). Use dentro de áreas clicáveis no
 * lugar do Chip do Paper, que no web vira <button> e gera <button> aninhado.
 */
export function Tag({
  label,
  icon,
  background,
  color,
}: {
  label: string;
  icon?: IconName;
  background?: string;
  color?: string;
}) {
  const theme = useTheme();
  const fg = color ?? theme.colors.onSurfaceVariant;
  return (
    <View style={[styles.tag, { backgroundColor: background ?? theme.colors.surfaceVariant }]}>
      {icon ? <MaterialCommunityIcons name={icon} size={14} color={fg} /> : null}
      <Text variant="labelMedium" numberOfLines={1} style={{ color: fg, fontFamily: F.semibold }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
});
