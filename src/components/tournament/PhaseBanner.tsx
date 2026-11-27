import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Button, Icon, Portal, Surface, Text, useTheme } from "react-native-paper";
import { useFinishTournament, useStartKnockout } from "@/api/tournaments";
import { knockoutFromGroups } from "@/lib/fixtures/groups";
import { useFeedback } from "@/providers/FeedbackProvider";
import { trophyGold } from "@/theme";
import type { TournamentData } from "./context";
import { F } from "@/fonts";
import { Confetti, FadeIn, Float } from "../motion";

/**
 * Quando cada torneio encerrado foi visto pela primeira vez nesta sessão.
 * O confete só aparece nos primeiros segundos (idempotente, seguro no StrictMode).
 */
const firstSeen = new Map<number, number>();
/** Confete só para títulos recém-conquistados (últimos 10 min), na primeira vez que a tela abre. */
function isFreshCelebration(id: number, finishedAt: string | null) {
  if (!finishedAt || Date.now() - new Date(finishedAt).getTime() > 10 * 60_000) return false;
  if (!firstSeen.has(id)) firstSeen.set(id, Date.now());
  return Date.now() - firstSeen.get(id)! < 4000;
}

/** Avisos de fase: campeão, gerar mata-mata, encerrar torneio. */
export function PhaseBanner({ data }: { data: TournamentData }) {
  const theme = useTheme();
  const { toast, confirm, fail } = useFeedback();
  const startKnockout = useStartKnockout(data.tournament.id);
  const finish = useFinishTournament(data.tournament.id);
  const { tournament } = data;

  if (tournament.status === "finished") {
    const champ = tournament.champion_player_id ? data.lookup[tournament.champion_player_id] : null;
    return (
      <FadeIn>
        {champ && isFreshCelebration(tournament.id, tournament.finished_at) ? (
          <Portal>
            <Confetti />
          </Portal>
        ) : null}
        <LinearGradient
          colors={theme.dark ? ["#3A2E00", "#5C4800", "#2B2000"] : ["#FFF3C4", "#FFE08A", "#F5C842"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.champion}
        >
          <Float>
            <View style={[styles.trophyRing, { borderColor: trophyGold }]}>
              <Icon source="trophy" size={44} color={trophyGold} />
            </View>
          </Float>
          <View style={{ flex: 1 }}>
            <Text style={[styles.champLabel, { color: theme.colors.onTertiaryContainer }]}>CAMPEÃO</Text>
            <Text style={[styles.champName, { color: theme.colors.onTertiaryContainer }]} numberOfLines={2}>
              {champ?.name ?? "—"}
            </Text>
            {champ?.team_name ? (
              <Text variant="bodyMedium" style={{ color: theme.colors.onTertiaryContainer }}>
                {champ.team_name}
              </Text>
            ) : null}
          </View>
        </LinearGradient>
      </FadeIn>
    );
  }

  if (tournament.status !== "active") return null;

  const needsKnockout = data.format === "groups_knockout" && data.knockoutMatches.length === 0;

  if (needsKnockout && data.groupStageDone && data.canEdit) {
    const generate = async () => {
      const ranking = Object.fromEntries(
        Object.entries(data.ranking).map(([g, rows]) => [g, rows.map((r) => r.playerId)]),
      );
      const matches = knockoutFromGroups(ranking, data.settings.qualifiers_per_group, {
        legs: data.settings.knockout_legs,
        thirdPlace: data.settings.third_place,
      });
      const ok = await confirm({
        title: "Gerar o mata-mata?",
        message: "A classificação dos grupos será usada para montar o chaveamento. Depois disso os jogos de grupo não poderão ser reabertos sem reiniciar o torneio.",
        confirmLabel: "Gerar",
      });
      if (!ok) return;
      startKnockout.mutate(matches, {
        onSuccess: () => toast("Mata-mata gerado! Veja a aba Chaveamento."),
        onError: (e) => fail(e),
      });
    };
    return (
      <Surface elevation={1} style={[styles.banner, { backgroundColor: theme.colors.primaryContainer }]}>
        <Icon source="tournament" size={32} color={theme.colors.onPrimaryContainer} />
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text variant="titleMedium" style={{ fontFamily: F.heavy, color: theme.colors.onPrimaryContainer }}>
            Fase de grupos encerrada!
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onPrimaryContainer }}>
            Gere o mata-mata com os classificados.
          </Text>
        </View>
        <Button mode="contained" onPress={generate} loading={startKnockout.isPending}>
          Gerar mata-mata
        </Button>
      </Surface>
    );
  }

  if (data.allFinished && !needsKnockout && data.isOwner) {
    const champ = data.suggestedChampion ? data.lookup[data.suggestedChampion] : null;
    const close = async () => {
      const ok = await confirm({
        title: "Encerrar torneio?",
        message: champ ? `${champ.name} será registrado como campeão.` : "Nenhum campeão será registrado.",
        confirmLabel: "Encerrar",
      });
      if (!ok) return;
      finish.mutate(data.suggestedChampion, {
        onSuccess: () => toast("Torneio encerrado. Parabéns ao campeão! 🏆"),
        onError: (e) => fail(e),
      });
    };
    return (
      <Surface elevation={1} style={[styles.banner, { backgroundColor: theme.colors.tertiaryContainer }]}>
        <Icon source="flag-checkered" size={32} color={theme.colors.onTertiaryContainer} />
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text variant="titleMedium" style={{ fontFamily: F.heavy, color: theme.colors.onTertiaryContainer }}>
            Todos os jogos foram disputados
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onTertiaryContainer }}>
            {champ ? `Campeão: ${champ.name}` : "Encerre o torneio para registrar o campeão."}
          </Text>
        </View>
        <Button mode="contained" icon="trophy" onPress={close} loading={finish.isPending}>
          Encerrar
        </Button>
      </Surface>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  champion: { borderRadius: 22, padding: 20, flexDirection: "row", alignItems: "center", gap: 18, overflow: "hidden" },
  trophyRing: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.35)" },
  champLabel: { fontFamily: F.semibold, letterSpacing: 2, fontSize: 12 },
  champName: { fontFamily: F.heavy, fontSize: 32, lineHeight: 36 },
  banner: { borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 16, flexWrap: "wrap" },
});
