import { StyleSheet, View } from "react-native";
import { Button, Chip, Surface, Text, useTheme } from "react-native-paper";
import { type Format, type Match, type MatchDraft } from "@/lib/domain";
import { groupByRound, type InitialDraw } from "@/lib/fixtures/build";
import { BracketView } from "./BracketView";
import { MatchCard, type PlayerLookup } from "./MatchCard";
import { F } from "@/fonts";

/** Converte rascunhos de jogos em objetos Match para reaproveitar os componentes de exibição. */
export function draftsToMatches(drafts: MatchDraft[]): Match[] {
  return drafts.map((d, i) => ({
    ...d,
    id: -(i + 1),
    tournament_id: 0,
    home_goals: null,
    away_goals: null,
    home_penalties: null,
    away_penalties: null,
    status: "scheduled",
    winner_player_id: null,
    played_at: null,
    created_at: "",
    updated_at: "",
  }));
}

/** Prévia do sorteio antes de iniciar o torneio, com botão de re-sortear. */
export function DrawPreview({
  format,
  draw,
  players,
  onReshuffle,
}: {
  format: Format;
  draw: InitialDraw;
  players: PlayerLookup;
  onReshuffle: () => void;
}) {
  const theme = useTheme();
  const matches = draftsToMatches(draw.matches);
  const total = matches.filter((m) => m.home_player_id !== null && m.away_player_id !== null).length;

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text variant="titleMedium" style={{ fontFamily: F.displayBold }}>
            Prévia do sorteio
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {format === "knockout"
              ? `${matches.length} jogos no chaveamento`
              : `${total} jogos${format === "groups_knockout" ? " na fase de grupos" : ""}`}
          </Text>
        </View>
        <Button icon="dice-multiple" mode="outlined" onPress={onReshuffle}>
          Sortear de novo
        </Button>
      </View>

      {format === "groups_knockout" ? (
        <View style={styles.groups}>
          {Object.entries(
            Object.entries(draw.groups).reduce<Record<string, number[]>>((acc, [id, label]) => {
              if (label) (acc[label] ??= []).push(Number(id));
              return acc;
            }, {}),
          )
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([label, ids]) => (
              <Surface key={label} elevation={1} style={[styles.group, { backgroundColor: theme.colors.surface }]}>
                <Text variant="titleSmall" style={{ fontFamily: F.heavy, color: theme.colors.primary }}>
                  Grupo {label}
                </Text>
                <View style={styles.chips}>
                  {ids.map((id) => (
                    <Chip key={id} compact>
                      {players[id]?.name}
                    </Chip>
                  ))}
                </View>
              </Surface>
            ))}
        </View>
      ) : null}

      {format === "knockout" ? (
        <BracketView matches={matches} players={players} />
      ) : (
        groupByRound(matches)
          .slice(0, 3)
          .map(([round, list]) => (
            <View key={round} style={{ gap: 8 }}>
              <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
                Rodada {round + 1}
              </Text>
              {list.map((m) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  players={players}
                  dense
                  caption={m.group_label ? `Grupo ${m.group_label}` : undefined}
                />
              ))}
            </View>
          ))
      )}
      {format !== "knockout" && groupByRound(matches).length > 3 ? (
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
          … e mais {groupByRound(matches).length - 3} rodadas
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  groups: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  group: { borderRadius: 14, padding: 12, gap: 8, flexGrow: 1, flexBasis: 220 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
