import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Searchbar, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import type { Player } from "@/lib/domain";
import { haptic } from "@/lib/haptics";
import { PressableScale } from "./motion";
import { PlayerAvatar } from "./PlayerAvatar";
import { PlayerDialog } from "./PlayerDialog";

/** Seleção de jogadores do elenco para um torneio (com cadastro rápido). */
export function PlayerPicker({
  players,
  selected,
  onChange,
}: {
  players: Player[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const theme = useTheme();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const active = useMemo(() => players.filter((p) => !p.archived_at), [players]);
  const list = useMemo(
    () => active.filter((p) => `${p.name} ${p.nickname ?? ""}`.toLowerCase().includes(query.toLowerCase())),
    [active, query],
  );
  const set = new Set(selected);
  const toggle = (id: number) => {
    haptic.select();
    onChange(set.has(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  const allSelected = active.length > 0 && active.every((p) => set.has(p.id));

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.header}>
        <View style={[styles.counter, { backgroundColor: theme.colors.primaryContainer }]}>
          <Text style={[styles.counterValue, { color: theme.colors.onPrimaryContainer }]}>{selected.length}</Text>
          <Text variant="labelMedium" style={{ color: theme.colors.onPrimaryContainer }}>
            selecionado{selected.length === 1 ? "" : "s"}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <Button compact onPress={() => onChange(allSelected ? [] : active.map((p) => p.id))}>
          {allSelected ? "Limpar" : "Selecionar todos"}
        </Button>
        <Button compact mode="contained-tonal" icon="account-plus" onPress={() => setAdding(true)}>
          Novo
        </Button>
      </View>
      {active.length > 8 ? <Searchbar placeholder="Buscar" value={query} onChangeText={setQuery} /> : null}

      <View style={styles.grid}>
        {list.map((p) => {
          const on = set.has(p.id);
          return (
            <View key={p.id} style={styles.cell}>
              <PressableScale
                onPress={() => toggle(p.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={p.name}
                hoverLift={false}
              >
                <View
                  style={[
                    styles.item,
                    {
                      backgroundColor: on ? theme.colors.primaryContainer : theme.colors.surface,
                      borderColor: on ? theme.colors.primary : theme.colors.outlineVariant,
                    },
                  ]}
                >
                  <PlayerAvatar name={p.name} uri={p.avatar_url} size={34} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      variant="bodyLarge"
                      numberOfLines={1}
                      style={{ fontFamily: F.semibold, color: on ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}
                    >
                      {p.name}
                    </Text>
                    {p.team_name || p.nickname ? (
                      <Text variant="bodySmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant }}>
                        {[p.nickname, p.team_name].filter(Boolean).join(" · ")}
                      </Text>
                    ) : null}
                  </View>
                  <MaterialCommunityIcons
                    name={on ? "check-circle" : "circle-outline"}
                    size={24}
                    color={on ? theme.colors.primary : theme.colors.outline}
                  />
                </View>
              </PressableScale>
            </View>
          );
        })}
      </View>
      {!active.length ? (
        <Text style={{ padding: 16, textAlign: "center" }}>
          Seu elenco está vazio. Toque em “Novo” para cadastrar jogadores.
        </Text>
      ) : null}
      <PlayerDialog
        player={adding ? "new" : null}
        onDismiss={() => setAdding(false)}
        onCreated={(p) => onChange([...selected, p.id])}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  counter: { flexDirection: "row", alignItems: "baseline", gap: 6, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  counterValue: { fontFamily: F.heavy, fontSize: 22, lineHeight: 26 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  cell: { padding: 4, flexGrow: 1, flexBasis: 260, maxWidth: "100%" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
  },
});
