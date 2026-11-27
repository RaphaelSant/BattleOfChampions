import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, HelperText, ProgressBar, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { usePlayers } from "@/api/players";
import { useCreateTournament } from "@/api/tournaments";
import { DrawPreview } from "@/components/DrawPreview";
import type { PlayerLookup } from "@/components/MatchCard";
import { PlayerPicker } from "@/components/PlayerPicker";
import { Screen } from "@/components/Screen";
import { SettingsForm } from "@/components/SettingsForm";
import {
  DEFAULT_SETTINGS,
  type Format,
  FORMAT_DESCRIPTIONS,
  FORMAT_LABELS,
  type TournamentSettings,
} from "@/lib/domain";
import { buildInitialDraw, validateStart } from "@/lib/fixtures/build";
import { useFeedback } from "@/providers/FeedbackProvider";
import { F } from "@/fonts";

const FORMATS: { value: Format; icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"] }[] = [
  { value: "league_single", icon: "format-list-numbered" },
  { value: "league_double", icon: "swap-horizontal" },
  { value: "knockout", icon: "tournament" },
  { value: "groups_knockout", icon: "view-grid-outline" },
];

const STEPS = ["Formato", "Jogadores", "Regras", "Sorteio"];

export default function NewTournament() {
  const theme = useTheme();
  const router = useRouter();
  const { toast, fail } = useFeedback();
  const players = usePlayers();
  const create = useCreateTournament();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [format, setFormat] = useState<Format>("league_double");
  const [settings, setSettings] = useState<TournamentSettings>(DEFAULT_SETTINGS);
  const [selected, setSelected] = useState<number[]>([]);
  const [drawKey, setDrawKey] = useState(0);

  const lookup: PlayerLookup = useMemo(
    () => Object.fromEntries((players.data ?? []).map((p) => [p.id, p])),
    [players.data],
  );
  const check = validateStart(format, settings, selected.length);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const draw = useMemo(() => buildInitialDraw(format, settings, selected), [format, settings, selected, drawKey]);

  const canNext = [name.trim().length >= 2, selected.length >= 2, check.ok, check.ok][step];

  const submit = async (start: boolean) => {
    try {
      const id = await create.mutateAsync({
        name,
        format,
        settings,
        participants: selected.map((pid) => ({
          player_id: pid,
          group_label: draw.groups[pid] ?? null,
          seed: draw.seeds[pid] ?? null,
        })),
        matches: start ? draw.matches : undefined,
      });
      toast(start ? "Torneio iniciado! Bom jogo! ⚽" : "Rascunho salvo.", start ? "success" : "info");
      router.replace(`/tournaments/${id}`);
    } catch (e) {
      fail(e);
    }
  };

  return (
    <Screen maxWidth={760}>
      <View style={{ gap: 8 }}>
        <View style={styles.steps}>
          {STEPS.map((s, i) => (
            <Pressable
              key={s}
              onPress={() => i < step && setStep(i)}
              style={styles.step}
              accessibilityRole="button"
              accessibilityState={{ selected: i === step, disabled: i > step }}
            >
              <View
                style={[
                  styles.stepDot,
                  { backgroundColor: i <= step ? theme.colors.primary : theme.colors.surfaceVariant },
                ]}
              >
                <Text style={{ color: i <= step ? theme.colors.onPrimary : theme.colors.onSurfaceVariant, fontFamily: F.displayBold }}>
                  {i + 1}
                </Text>
              </View>
              <Text variant="labelMedium" style={{ color: i === step ? theme.colors.primary : theme.colors.onSurfaceVariant }}>
                {s}
              </Text>
            </Pressable>
          ))}
        </View>
        <ProgressBar progress={(step + 1) / STEPS.length} />
      </View>

      {step === 0 ? (
        <View style={{ gap: 16 }}>
          <TextInput
            mode="outlined"
            label="Nome do torneio"
            placeholder="Ex.: Copa da Firma 2026"
            value={name}
            onChangeText={setName}
            maxLength={80}
            autoFocus
          />
          <Text variant="titleMedium" style={{ fontFamily: F.displayBold }}>
            Formato
          </Text>
          <View style={styles.formats}>
            {FORMATS.map((f) => {
              const active = format === f.value;
              return (
                <Pressable
                  key={f.value}
                  onPress={() => setFormat(f.value)}
                  style={styles.formatWrap}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <Surface
                    elevation={active ? 2 : 0}
                    style={[
                      styles.formatCard,
                      {
                        backgroundColor: active ? theme.colors.primaryContainer : theme.colors.surface,
                        borderColor: active ? theme.colors.primary : theme.colors.outlineVariant,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={f.icon}
                      size={28}
                      color={active ? theme.colors.onPrimaryContainer : theme.colors.primary}
                    />
                    <Text variant="titleSmall" style={{ fontFamily: F.heavy }}>
                      {FORMAT_LABELS[f.value]}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {FORMAT_DESCRIPTIONS[f.value]}
                    </Text>
                  </Surface>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {step === 1 ? (
        <PlayerPicker players={players.data ?? []} selected={selected} onChange={setSelected} />
      ) : null}

      {step === 2 ? (
        <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SettingsForm format={format} value={settings} onChange={setSettings} playerCount={selected.length} />
        </Surface>
      ) : null}

      {step === 3 ? (
        check.ok ? (
          <DrawPreview format={format} draw={draw} players={lookup} onReshuffle={() => setDrawKey((k) => k + 1)} />
        ) : (
          <HelperText type="error" visible>
            {check.message}
          </HelperText>
        )
      ) : null}

      {step >= 1 && !check.ok && step !== 3 && selected.length >= 2 ? (
        <HelperText type="error" visible>
          {check.message}
        </HelperText>
      ) : null}

      <View style={styles.actions}>
        {step > 0 ? (
          <Button onPress={() => setStep(step - 1)} icon="arrow-left">
            Voltar
          </Button>
        ) : (
          <View />
        )}
        {step < STEPS.length - 1 ? (
          <Button mode="contained" onPress={() => setStep(step + 1)} disabled={!canNext} icon="arrow-right" contentStyle={{ flexDirection: "row-reverse" }}>
            Continuar
          </Button>
        ) : (
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <Button mode="outlined" onPress={() => submit(false)} disabled={create.isPending}>
              Salvar rascunho
            </Button>
            <Button
              mode="contained"
              icon="whistle"
              onPress={() => submit(true)}
              disabled={!check.ok || create.isPending}
              loading={create.isPending}
            >
              Iniciar torneio
            </Button>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: "row", justifyContent: "space-between" },
  step: { alignItems: "center", gap: 4, flex: 1 },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  formats: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  formatWrap: { width: "50%", padding: 6, minWidth: 160, flexGrow: 1 },
  formatCard: { borderRadius: 16, padding: 14, gap: 6, borderWidth: 2, minHeight: 140 },
  card: { borderRadius: 16, padding: 16 },
  actions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" },
});
