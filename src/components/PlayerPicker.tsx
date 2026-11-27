import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Checkbox, Searchbar, Surface, Text, TouchableRipple, useTheme } from "react-native-paper";
import type { Player } from "@/lib/domain";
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
  const toggle = (id: number) => onChange(set.has(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const allSelected = active.length > 0 && active.every((p) => set.has(p.id));

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.header}>
        <Text variant="titleMedium" style={{ fontWeight: "700", flex: 1 }}>
          {selected.length} selecionado{selected.length === 1 ? "" : "s"}
        </Text>
        <Button compact onPress={() => onChange(allSelected ? [] : active.map((p) => p.id))}>
          {allSelected ? "Limpar" : "Selecionar todos"}
        </Button>
        <Button compact mode="contained-tonal" icon="account-plus" onPress={() => setAdding(true)}>
          Novo
        </Button>
      </View>
      {active.length > 8 ? <Searchbar placeholder="Buscar" value={query} onChangeText={setQuery} /> : null}
      <Surface elevation={1} style={[styles.list, { backgroundColor: theme.colors.surface }]}>
        {list.map((p) => (
          <TouchableRipple key={p.id} onPress={() => toggle(p.id)} accessibilityRole="checkbox">
            <View style={styles.item}>
              <Checkbox.Android status={set.has(p.id) ? "checked" : "unchecked"} onPress={() => toggle(p.id)} />
              <PlayerAvatar name={p.name} size={32} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyLarge" style={{ fontWeight: "600" }}>
                  {p.name}
                </Text>
                {p.team_name || p.nickname ? (
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {[p.nickname, p.team_name].filter(Boolean).join(" · ")}
                  </Text>
                ) : null}
              </View>
            </View>
          </TouchableRipple>
        ))}
        {!active.length ? (
          <Text style={{ padding: 16, textAlign: "center" }}>
            Seu elenco está vazio. Toque em “Novo” para cadastrar jogadores.
          </Text>
        ) : null}
      </Surface>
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
  list: { borderRadius: 16, overflow: "hidden", paddingVertical: 4 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 8, paddingVertical: 6 },
});
