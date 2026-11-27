import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import { haptic } from "@/lib/haptics";

export interface TabItem {
  value: string;
  label: string;
  icon: string;
}

/** Abas em "pílulas" com destaque da aba ativa (rolagem horizontal no celular). */
export function TabBar({ items, value, onChange }: { items: TabItem[]; value: string; onChange: (v: string) => void }) {
  const theme = useTheme();
  return (
    // flexGrow 0: dentro de colunas que crescem, o ScrollView horizontal não deve esticar na vertical
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.row}>
      <View style={[styles.track, { backgroundColor: theme.colors.surfaceVariant }]} accessibilityRole="tablist">
        {items.map((t) => {
          const active = t.value === value;
          return (
            <Pressable
              key={t.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) haptic.select();
                onChange(t.value);
              }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.tab,
                {
                  backgroundColor: active
                    ? theme.colors.primary
                    : hovered
                      ? theme.colors.surface
                      : "transparent",
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <MaterialCommunityIcons
                name={t.icon as React.ComponentProps<typeof MaterialCommunityIcons>["name"]}
                size={18}
                color={active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
              />
              <Text style={[styles.label, { color: active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant }]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 2 },
  track: { flexDirection: "row", borderRadius: 999, padding: 4, gap: 4 },
  tab: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999 },
  label: { fontFamily: F.semibold, fontSize: 14 },
});
