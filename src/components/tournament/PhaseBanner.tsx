import { StyleSheet, View } from "react-native";
import { Button, Icon, Surface, Text, useTheme } from "react-native-paper";
import { useFinishTournament, useStartKnockout } from "@/api/tournaments";
import { errorMessage } from "@/lib/errors";
import { knockoutFromGroups } from "@/lib/fixtures/groups";
import { useFeedback } from "@/providers/FeedbackProvider";
import { trophyGold } from "@/theme";
import type { TournamentData } from "./context";

/** Avisos de fase: campeão, gerar mata-mata, encerrar torneio. */
export function PhaseBanner({ data }: { data: TournamentData }) {
  const theme = useTheme();
  const { toast, confirm } = useFeedback();
  const startKnockout = useStartKnockout(data.tournament.id);
  const finish = useFinishTournament(data.tournament.id);
  const { tournament } = data;

  if (tournament.status === "finished") {
    const champ = tournament.champion_player_id ? data.lookup[tournament.champion_player_id] : null;
    return (
      <Surface elevation={2} style={[styles.banner, { backgroundColor: theme.colors.tertiaryContainer }]}>
        <Icon source="trophy" size={44} color={trophyGold} />
        <View style={{ flex: 1 }}>
          <Text variant="labelLarge" style={{ color: theme.colors.onTertiaryContainer }}>
            CAMPEÃO
          </Text>
          <Text variant="headlineSmall" style={{ fontWeight: "900", color: theme.colors.onTertiaryContainer }}>
            {champ?.name ?? "—"}
          </Text>
        </View>
      </Surface>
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
        onError: (e) => toast(errorMessage(e)),
      });
    };
    return (
      <Surface elevation={1} style={[styles.banner, { backgroundColor: theme.colors.primaryContainer }]}>
        <Icon source="tournament" size={32} color={theme.colors.onPrimaryContainer} />
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text variant="titleMedium" style={{ fontWeight: "800", color: theme.colors.onPrimaryContainer }}>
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
        onError: (e) => toast(errorMessage(e)),
      });
    };
    return (
      <Surface elevation={1} style={[styles.banner, { backgroundColor: theme.colors.tertiaryContainer }]}>
        <Icon source="flag-checkered" size={32} color={theme.colors.onTertiaryContainer} />
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text variant="titleMedium" style={{ fontWeight: "800", color: theme.colors.onTertiaryContainer }}>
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
  banner: { borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 16, flexWrap: "wrap" },
});
