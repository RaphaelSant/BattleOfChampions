import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { List, Surface, Text, useTheme } from "react-native-paper";
import { usePlayer } from "@/api/players";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { Screen } from "@/components/Screen";
import { ErrorView, LoadingView } from "@/components/States";
import { StatusChip } from "@/components/StatusChip";
import { type Format, FORMAT_LABELS } from "@/lib/domain";
import { F } from "@/fonts";

function Stat({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  const theme = useTheme();
  return (
    <Surface
      elevation={1}
      style={[styles.stat, { backgroundColor: highlight ? theme.colors.tertiaryContainer : theme.colors.surface }]}
    >
      <Text variant="headlineMedium" style={{ fontFamily: F.heavy, color: highlight ? theme.colors.onTertiaryContainer : theme.colors.primary }}>
        {value}
      </Text>
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>
    </Surface>
  );
}

export default function PlayerScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, error, refetch } = usePlayer(Number(id));

  if (isLoading) return <LoadingView />;
  if (error || !data) return <ErrorView error={error} onRetry={refetch} />;

  const { player, stats, tournaments } = data;
  const played = stats?.played ?? 0;
  const winRate = played ? Math.round(((stats?.wins ?? 0) / played) * 100) : 0;

  return (
    <Screen maxWidth={760}>
      <Stack.Screen options={{ title: player.name }} />
      <View style={{ alignItems: "center", gap: 6 }}>
        <PlayerAvatar name={player.name} size={80} />
        <Text variant="headlineSmall" style={{ fontFamily: F.heavy }}>
          {player.name}
        </Text>
        {player.nickname || player.team_name ? (
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {[player.nickname && `"${player.nickname}"`, player.team_name].filter(Boolean).join(" · ")}
          </Text>
        ) : null}
      </View>

      <View style={styles.stats}>
        <Stat label="Títulos" value={stats?.titles ?? 0} highlight={(stats?.titles ?? 0) > 0} />
        <Stat label="Torneios" value={stats?.tournaments ?? 0} />
        <Stat label="Jogos" value={played} />
        <Stat label="Aproveitamento" value={`${winRate}%`} />
        <Stat label="Vitórias" value={stats?.wins ?? 0} />
        <Stat label="Empates" value={stats?.draws ?? 0} />
        <Stat label="Derrotas" value={stats?.losses ?? 0} />
        <Stat label="Saldo" value={(stats?.goals_for ?? 0) - (stats?.goals_against ?? 0)} />
      </View>

      <Surface elevation={1} style={[styles.list, { backgroundColor: theme.colors.surface }]}>
        <Text variant="titleMedium" style={{ fontFamily: F.heavy, padding: 16, paddingBottom: 4 }}>
          Torneios
        </Text>
        {tournaments.length ? (
          tournaments.map((t) => (
            <List.Item
              key={t.id}
              title={t.name}
              description={FORMAT_LABELS[t.format as Format]}
              left={(p) => (
                <List.Icon {...p} icon={t.champion_player_id === player.id ? "trophy" : "soccer-field"} color={t.champion_player_id === player.id ? theme.colors.tertiary : undefined} />
              )}
              right={() => <StatusChip status={t.status} />}
              onPress={() => router.push(`/tournaments/${t.id}`)}
            />
          ))
        ) : (
          <Text style={{ padding: 16 }}>Ainda não participou de nenhum torneio.</Text>
        )}
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: { borderRadius: 16, padding: 14, alignItems: "center", flexGrow: 1, flexBasis: 140 },
  list: { borderRadius: 16, overflow: "hidden", paddingBottom: 8 },
});
