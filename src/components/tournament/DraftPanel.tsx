import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, HelperText, Surface, Text, useTheme } from "react-native-paper";
import { usePlayers } from "@/api/players";
import { useSetParticipants, useStartTournament, useUpdateTournament } from "@/api/tournaments";
import { errorMessage } from "@/lib/errors";
import { buildInitialDraw, validateStart } from "@/lib/fixtures/build";
import type { Player, TournamentSettings } from "@/lib/domain";
import { useFeedback } from "@/providers/FeedbackProvider";
import { DrawPreview } from "../DrawPreview";
import type { PlayerLookup } from "../MatchCard";
import { PlayerPicker } from "../PlayerPicker";
import { SettingsForm } from "../SettingsForm";
import type { TournamentData } from "./context";

/** Torneio em rascunho: ajustar participantes/regras, sortear e iniciar. */
export function DraftPanel({ data }: { data: TournamentData }) {
  const theme = useTheme();
  const { toast } = useFeedback();
  const id = data.tournament.id;
  const roster = usePlayers();
  const setParticipants = useSetParticipants(id);
  const start = useStartTournament(id);
  const updateTournament = useUpdateTournament(id);

  const [selected, setSelected] = useState<number[]>(() => data.participants.map((p) => p.id));
  const [settings, setSettings] = useState<TournamentSettings>(data.settings);
  const [drawKey, setDrawKey] = useState(0);
  const [useSavedGroups, setUseSavedGroups] = useState(true);

  // elenco próprio + participantes já adicionados (podem ser de outro organizador)
  const pickable = useMemo(() => {
    const map = new Map<number, Player>();
    for (const p of roster.data ?? []) map.set(p.id, p);
    for (const p of data.participants) map.set(p.id, p);
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [roster.data, data.participants]);

  const lookup: PlayerLookup = useMemo(() => Object.fromEntries(pickable.map((p) => [p.id, p])), [pickable]);

  const savedGroups = useMemo(() => {
    const g: Record<string, number[]> = {};
    for (const p of data.participants) if (p.group_label && selected.includes(p.id)) (g[p.group_label] ??= []).push(p.id);
    const complete =
      Object.keys(g).length === settings.groups_count &&
      Object.values(g).flat().length === selected.length;
    return complete ? g : undefined;
  }, [data.participants, selected, settings.groups_count]);

  const check = validateStart(data.format, settings, selected.length);
  const draw = useMemo(
    () =>
      buildInitialDraw(data.format, settings, selected, {
        fixedGroups: useSavedGroups ? savedGroups : undefined,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.format, settings, selected, drawKey, useSavedGroups, savedGroups],
  );

  const participantsRows = () =>
    selected.map((pid) => ({ player_id: pid, group_label: draw.groups[pid] ?? null, seed: draw.seeds[pid] ?? null }));

  const saveDraft = async () => {
    try {
      if (data.isOwner) await updateTournament.mutateAsync({ settings });
      await setParticipants.mutateAsync(participantsRows());
      toast("Rascunho salvo.");
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  const startNow = async () => {
    try {
      if (data.isOwner) await updateTournament.mutateAsync({ settings });
      await setParticipants.mutateAsync(participantsRows());
      await start.mutateAsync(draw.matches);
      toast("Torneio iniciado! Bom jogo! ⚽");
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  const busy = setParticipants.isPending || start.isPending || updateTournament.isPending;

  if (!data.canEdit) {
    return (
      <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text variant="titleMedium">Este torneio ainda está sendo preparado.</Text>
        <Text variant="bodyMedium">Quando o organizador iniciar, os jogos aparecem aqui.</Text>
      </Surface>
    );
  }

  return (
    <View style={{ gap: 16 }}>
      <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text variant="titleMedium" style={{ fontWeight: "800" }}>
          1. Participantes
        </Text>
        <PlayerPicker players={pickable} selected={selected} onChange={setSelected} />
      </Surface>

      {data.isOwner ? (
        <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text variant="titleMedium" style={{ fontWeight: "800" }}>
            2. Regras
          </Text>
          <SettingsForm format={data.format} value={settings} onChange={setSettings} playerCount={selected.length} />
        </Surface>
      ) : null}

      <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text variant="titleMedium" style={{ fontWeight: "800" }}>
          {data.isOwner ? "3." : "2."} Sorteio
        </Text>
        {check.ok ? (
          <DrawPreview
            format={data.format}
            draw={draw}
            players={lookup}
            onReshuffle={() => {
              setUseSavedGroups(false);
              setDrawKey((k) => k + 1);
            }}
          />
        ) : (
          <HelperText type="error" visible>
            {check.message}
          </HelperText>
        )}
      </Surface>

      <View style={styles.actions}>
        <Button mode="outlined" onPress={saveDraft} disabled={busy}>
          Salvar rascunho
        </Button>
        <Button mode="contained" icon="whistle" onPress={startNow} disabled={!check.ok || busy} loading={start.isPending}>
          Iniciar torneio
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, gap: 12 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" },
});
