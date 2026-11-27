import { ScrollView, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { knockoutRoundName, type Match } from "@/lib/domain";
import { MatchCard, type PlayerLookup } from "./MatchCard";
import { F } from "@/fonts";

/** Chaveamento do mata-mata em colunas (rolagem horizontal no celular). */
export function BracketView({
  matches,
  players,
  onPressMatch,
}: {
  matches: Match[];
  players: PlayerLookup;
  onPressMatch?: (m: Match) => void;
}) {
  const theme = useTheme();
  const ko = matches.filter((m) => m.stage === "knockout");
  const third = matches.filter((m) => m.stage === "third_place");
  if (!ko.length) return null;
  const totalRounds = Math.max(...ko.map((m) => m.round)) + 1;
  // a 1ª rodada pode ter byes: o total de rodadas vem do maior round + 1
  const rounds = Array.from({ length: totalRounds }, (_, r) =>
    ko.filter((m) => m.round === r).sort((a, b) => a.position - b.position || a.leg - b.leg),
  );

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.container}>
      {rounds.map((list, r) => {
        const isFinal = r === totalRounds - 1;
        return (
          <View key={r} style={styles.column}>
            <Text
              variant="titleSmall"
              style={[styles.header, { color: isFinal ? theme.colors.tertiary : theme.colors.primary }]}
            >
              {isFinal ? "🏆 " : ""}
              {knockoutRoundName(r, totalRounds)}
            </Text>
            <View style={styles.matches}>
              {list.map((m) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  players={players}
                  dense
                  caption={m.leg === 2 ? "Volta" : list.some((x) => x.position === m.position && x.leg === 2) ? "Ida" : undefined}
                  onPress={onPressMatch ? () => onPressMatch(m) : undefined}
                />
              ))}
            </View>
            {isFinal && third.length ? (
              <View style={{ marginTop: 24, gap: 8 }}>
                <Text variant="titleSmall" style={[styles.header, { color: theme.colors.secondary }]}>
                  Disputa de 3º lugar
                </Text>
                {third.map((m) => (
                  <MatchCard
                    key={m.id}
                    match={m}
                    players={players}
                    dense
                    onPress={onPressMatch ? () => onPressMatch(m) : undefined}
                  />
                ))}
              </View>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingVertical: 8, paddingRight: 16 },
  column: { width: 280 },
  header: { fontFamily: F.heavy, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 },
  matches: { flex: 1, justifyContent: "space-around", gap: 10 },
});
