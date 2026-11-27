import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Dialog, HelperText, Portal, Text, useTheme } from "react-native-paper";
import { useSaveScore } from "@/api/tournaments";
import type { Match } from "@/lib/domain";
import { errorMessage } from "@/lib/errors";
import { useFeedback } from "@/providers/FeedbackProvider";
import type { PlayerLookup } from "./MatchCard";
import { ScoreStepper } from "./ScoreStepper";

/**
 * Lançamento/edição de placar. No mata-mata, quando o confronto termina
 * empatado (no agregado, se for ida e volta), pede a disputa de pênaltis.
 */
interface ScoreDialogProps {
  match: Match | null;
  /** todos os jogos do torneio (para calcular o agregado da ida) */
  siblings: Match[];
  players: PlayerLookup;
  isFinalRound: boolean;
  onDismiss: () => void;
}

export function ScoreDialog(props: ScoreDialogProps) {
  if (!props.match) return null;
  return <ScoreDialogInner key={props.match.id} {...props} match={props.match} />;
}

function ScoreDialogInner({
  match,
  siblings,
  players,
  isFinalRound,
  onDismiss,
}: {
  match: Match;
  /** todos os jogos do torneio (para calcular o agregado da ida) */
  siblings: Match[];
  players: PlayerLookup;
  isFinalRound: boolean;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const { toast } = useFeedback();
  const save = useSaveScore();
  const [home, setHome] = useState(match.home_goals ?? 0);
  const [away, setAway] = useState(match.away_goals ?? 0);
  const [penHome, setPenHome] = useState(match.home_penalties ?? 0);
  const [penAway, setPenAway] = useState(match.away_penalties ?? 0);

  const homeName = match.home_player_id ? players[match.home_player_id]?.name : "A definir";
  const awayName = match.away_player_id ? players[match.away_player_id]?.name : "A definir";
  const ready = match.home_player_id !== null && match.away_player_id !== null;

  const isKnockout = match.stage === "knockout" || match.stage === "third_place";
  const otherLeg =
    match.stage === "knockout"
      ? siblings.find(
          (s) => s.stage === "knockout" && s.round === match.round && s.position === match.position && s.leg !== match.leg,
        )
      : undefined;
  const isDecidingLeg = isKnockout && (match.leg === 2 || !otherLeg || isFinalRound);

  // agregado do ponto de vista do mandante deste jogo
  let aggHome = home;
  let aggAway = away;
  if (otherLeg && match.leg === 2 && otherLeg.status === "finished") {
    aggHome += otherLeg.away_goals ?? 0; // o mandante da volta foi visitante na ida
    aggAway += otherLeg.home_goals ?? 0;
  }
  const needsPenalties = isDecidingLeg && aggHome === aggAway && (!otherLeg || match.leg === 1 || otherLeg.status === "finished");
  const penaltiesInvalid = needsPenalties && penHome === penAway;

  const submit = async (status: "finished" | "scheduled") => {
    try {
      await save.mutateAsync({
        matchId: match.id,
        tournamentId: match.tournament_id,
        status,
        home_goals: status === "finished" ? home : null,
        away_goals: status === "finished" ? away : null,
        home_penalties: status === "finished" && needsPenalties ? penHome : null,
        away_penalties: status === "finished" && needsPenalties ? penAway : null,
      });
      toast(status === "finished" ? "Resultado salvo!" : "Jogo reaberto.");
      onDismiss();
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  return (
    <Portal>
      <Dialog visible onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title>{match.status === "finished" ? "Editar resultado" : "Lançar resultado"}</Dialog.Title>
        <Dialog.Content style={{ gap: 16 }}>
          {!ready ? (
            <Text>Os adversários deste confronto ainda não estão definidos.</Text>
          ) : (
            <>
              <View style={styles.row}>
                <ScoreStepper label={homeName} value={home} onChange={setHome} />
                <Text variant="headlineMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  ×
                </Text>
                <ScoreStepper label={awayName} value={away} onChange={setAway} />
              </View>
              {otherLeg && match.leg === 2 && otherLeg.status === "finished" ? (
                <Text variant="bodyMedium" style={styles.center}>
                  Agregado: {homeName} {aggHome} × {aggAway} {awayName}
                </Text>
              ) : null}
              {needsPenalties ? (
                <View style={[styles.pens, { backgroundColor: theme.colors.tertiaryContainer }]}>
                  <Text variant="titleSmall" style={[styles.center, { color: theme.colors.onTertiaryContainer }]}>
                    Disputa de pênaltis
                  </Text>
                  <View style={styles.row}>
                    <ScoreStepper compact label={homeName} value={penHome} onChange={setPenHome} max={30} />
                    <ScoreStepper compact label={awayName} value={penAway} onChange={setPenAway} max={30} />
                  </View>
                  {penaltiesInvalid ? (
                    <HelperText type="error" visible style={styles.center}>
                      Os pênaltis precisam ter um vencedor.
                    </HelperText>
                  ) : null}
                </View>
              ) : null}
            </>
          )}
        </Dialog.Content>
        <Dialog.Actions style={{ flexWrap: "wrap" }}>
          {match.status === "finished" ? (
            <Button onPress={() => submit("scheduled")} disabled={save.isPending} textColor={theme.colors.error}>
              Reabrir jogo
            </Button>
          ) : null}
          <Button onPress={onDismiss}>Cancelar</Button>
          <Button
            mode="contained"
            onPress={() => submit("finished")}
            loading={save.isPending}
            disabled={!ready || save.isPending || penaltiesInvalid}
          >
            Salvar
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { maxWidth: 520, width: "94%", alignSelf: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  center: { textAlign: "center" },
  pens: { borderRadius: 12, padding: 12, gap: 8 },
});
