import { useState } from "react";
import { StyleSheet } from "react-native";
import { Button, Dialog, Portal, TextInput } from "react-native-paper";
import { type PlayerInput, useCreatePlayers, useUpdatePlayer } from "@/api/players";
import type { Player } from "@/lib/domain";
import { errorMessage } from "@/lib/errors";
import { useFeedback } from "@/providers/FeedbackProvider";

/** Cadastro/edição de um jogador do elenco. */
export function PlayerDialog({
  player,
  onDismiss,
  onCreated,
}: {
  player: Player | "new" | null;
  onDismiss: () => void;
  onCreated?: (p: Player) => void;
}) {
  const { toast } = useFeedback();
  const create = useCreatePlayers();
  const update = useUpdatePlayer();
  const [form, setForm] = useState<PlayerInput>({ name: "" });
  const [lastKey, setLastKey] = useState<string | null>(null);

  const key = player === "new" ? "new" : player ? String(player.id) : null;
  if (key !== lastKey) {
    setLastKey(key);
    setForm(
      player && player !== "new"
        ? { name: player.name, nickname: player.nickname, team_name: player.team_name }
        : { name: "", nickname: "", team_name: "" },
    );
  }

  const invalid = form.name.trim().length < 1 || form.name.trim().length > 60;
  const pending = create.isPending || update.isPending;

  const submit = async () => {
    if (invalid) return;
    try {
      if (player === "new") {
        const [created] = await create.mutateAsync([form]);
        toast(`${created.name} entrou no elenco!`);
        onCreated?.(created);
      } else if (player) {
        await update.mutateAsync({ id: player.id, ...form });
        toast("Jogador atualizado.");
      }
      onDismiss();
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  return (
    <Portal>
      <Dialog visible={!!player} onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title>{player === "new" ? "Novo jogador" : "Editar jogador"}</Dialog.Title>
        <Dialog.Content style={{ gap: 12 }}>
          <TextInput
            mode="outlined"
            label="Nome *"
            value={form.name}
            onChangeText={(name) => setForm((f) => ({ ...f, name }))}
            autoFocus
            maxLength={60}
            onSubmitEditing={submit}
          />
          <TextInput
            mode="outlined"
            label="Apelido (opcional)"
            value={form.nickname ?? ""}
            onChangeText={(nickname) => setForm((f) => ({ ...f, nickname }))}
            maxLength={30}
          />
          <TextInput
            mode="outlined"
            label="Time que usa (opcional)"
            value={form.team_name ?? ""}
            onChangeText={(team_name) => setForm((f) => ({ ...f, team_name }))}
            maxLength={60}
            right={<TextInput.Icon icon="shield-outline" />}
          />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Cancelar</Button>
          <Button mode="contained" onPress={submit} disabled={invalid || pending} loading={pending}>
            Salvar
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { maxWidth: 480, width: "92%", alignSelf: "center" },
});
