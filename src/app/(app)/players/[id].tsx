import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { usePlayer, useSetPlayerPhoto } from "@/api/players";
import { useCareerReports } from "@/api/stats";
import { MatchCard } from "@/components/MatchCard";
import { FadeIn } from "@/components/motion";
import { PageTitle } from "@/components/PageTitle";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { FormBadges, formatDate, formatNumber, ReportSection, StatTile, tileGrid } from "@/components/reports/common";
import { PerformanceChart } from "@/components/reports/PerformanceChart";
import { Screen } from "@/components/Screen";
import { ErrorView, LoadingView } from "@/components/States";
import { StatusChip } from "@/components/StatusChip";
import { F } from "@/fonts";
import { pickSquareImage, removeAvatar, uploadAvatar } from "@/lib/avatar";
import { FORMAT_LABELS } from "@/lib/domain";
import { type OpponentRecord, playerProfile, type TournamentLine } from "@/lib/reports/career";
import type { PlayerGame } from "@/lib/reports/tournament";
import { useAuth } from "@/providers/AuthProvider";
import { useFeedback } from "@/providers/FeedbackProvider";
import { trophyGold } from "@/theme";

const MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export default function PlayerScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const playerId = Number(id);
  const { data, isLoading, error, refetch } = usePlayer(playerId);
  const reports = useCareerReports();
  const { userId } = useAuth();
  const { toast, fail } = useFeedback();
  const setPhoto = useSetPlayerPhoto();
  const [uploading, setUploading] = useState(false);

  const profile = useMemo(
    () => (reports.summaries ? playerProfile(reports.summaries, playerId) : null),
    [reports.summaries, playerId],
  );

  if (isLoading) return <LoadingView />;
  if (error || !data) return <ErrorView error={error} onRetry={refetch} />;

  const { player, stats } = data;
  const canEdit = player.owner_id === userId;
  const lookup = reports.lookup;

  const changePhoto = async (remove = false) => {
    try {
      let url: string | null = null;
      if (!remove) {
        const asset = await pickSquareImage();
        if (!asset || !userId) return;
        setUploading(true);
        url = await uploadAvatar(asset, userId, `jogador-${player.id}`);
      }
      await setPhoto.mutateAsync({ id: player.id, avatar_url: url });
      await removeAvatar(player.avatar_url).catch(() => {});
      await refetch();
      toast(remove ? "Foto removida." : "Foto do jogador atualizada.", remove ? "info" : "success");
    } catch (e) {
      fail(e);
    } finally {
      setUploading(false);
    }
  };

  // números do perfil (relatórios); enquanto carregam, usa a view de carreira
  const games = profile?.games ?? [];
  const played = profile ? games.length : (stats?.played ?? 0);
  const wins = profile ? games.filter((g) => g.outcome === "W").length : (stats?.wins ?? 0);
  const draws = profile ? games.filter((g) => g.outcome === "D").length : (stats?.draws ?? 0);
  const losses = played - wins - draws;
  const gf = profile ? games.reduce((s, g) => s + g.goalsFor, 0) : (stats?.goals_for ?? 0);
  const ga = profile ? games.reduce((s, g) => s + g.goalsAgainst, 0) : (stats?.goals_against ?? 0);
  const rate = played ? Math.round(((wins * 3 + draws) / (played * 3)) * 100) : 0;
  const titles = stats?.titles ?? 0;

  const gameCaption = (g: { match: { tournament_id: number } }) =>
    reports.summaries?.find((s) => s.tournament.id === g.match.tournament_id)?.tournament.name ?? "";

  return (
    <Screen maxWidth={860}>
      <Stack.Screen options={{ title: player.name }} />
      <PageTitle title={player.name} />

      <View style={{ alignItems: "center", gap: 6 }}>
        <PlayerAvatar name={player.name} uri={player.avatar_url} size={88} />
        {canEdit ? (
          <View style={{ flexDirection: "row", gap: 4 }}>
            <Button compact icon="camera-outline" loading={uploading} disabled={uploading} onPress={() => changePhoto()}>
              {player.avatar_url ? "Trocar foto" : "Adicionar foto"}
            </Button>
            {player.avatar_url ? (
              <Button compact icon="delete-outline" textColor={theme.colors.error} disabled={uploading} onPress={() => changePhoto(true)}>
                Remover
              </Button>
            ) : null}
          </View>
        ) : null}
        <Text variant="headlineSmall" style={{ fontFamily: F.heavy }}>
          {titles > 0 ? `${"🏆".repeat(Math.min(titles, 5))} ` : ""}
          {player.name}
        </Text>
        {player.nickname || player.team_name ? (
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {[player.nickname && `"${player.nickname}"`, player.team_name].filter(Boolean).join(" · ")}
          </Text>
        ) : null}
        {games.length ? (
          <View style={{ alignItems: "center", gap: 4, marginTop: 4 }}>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              ÚLTIMOS JOGOS
            </Text>
            <FormBadges outcomes={games.slice(-10).map((g) => g.outcome)} size={22} />
          </View>
        ) : null}
        {played > 0 ? (
          <Button
            mode="contained-tonal"
            compact
            icon="sword-cross"
            style={{ marginTop: 6 }}
            onPress={() => router.push({ pathname: "/stats", params: { tab: "rivalries", a: String(player.id) } })}
          >
            Ver rivalidades
          </Button>
        ) : null}
      </View>

      <View style={tileGrid}>
        <StatTile icon="trophy" label="Títulos" value={titles} highlight={titles > 0} />
        <StatTile icon="medal-outline" label="Vices" value={profile?.vices ?? 0} />
        <StatTile icon="podium" label="Pódios" value={profile?.podiums ?? 0} />
        <StatTile icon="flag-checkered" label="Torneios" value={profile?.lines.length ?? stats?.tournaments ?? 0} />
        <StatTile icon="percent" label="Aproveitamento" value={`${rate}%`} caption={`${wins}V ${draws}E ${losses}D`} />
        <StatTile icon="soccer-field" label="Jogos" value={played} />
        <StatTile icon="soccer" label="Gols pró" value={gf} caption={`${formatNumber(played ? gf / played : 0)} por jogo`} />
        <StatTile icon="shield-outline" label="Saldo" value={gf - ga > 0 ? `+${gf - ga}` : gf - ga} caption={`${ga} sofridos`} />
      </View>

      {profile && games.length ? (
        <>
          <PerformanceChart lines={profile.lines} />

          <ReportSection title="Recordes" icon="star-outline">
            <View style={styles.records}>
              <RecordItem
                icon="lightning-bolt-outline"
                label="Maior vitória"
                value={profile.biggestWin ? scoreFor(profile.biggestWin, lookup) : "—"}
              />
              <RecordItem
                icon="emoticon-sad-outline"
                label="Maior derrota"
                value={profile.biggestLoss ? scoreFor(profile.biggestLoss, lookup) : "—"}
              />
              <RecordItem
                icon="trending-up"
                label="Sequência de vitórias"
                value={`${profile.streaks.bestWin} (atual: ${profile.streaks.currentWin})`}
              />
              <RecordItem
                icon="shield-star-outline"
                label="Invencibilidade"
                value={`${profile.streaks.bestUnbeaten} jogos (atual: ${profile.streaks.currentUnbeaten})`}
              />
              <RecordItem icon="target" label="Freguês" value={opponentText(profile.mostBeaten, lookup, "wins")} />
              <RecordItem icon="skull-outline" label="Carrasco" value={opponentText(profile.nemesis, lookup, "losses")} />
            </View>
          </ReportSection>
        </>
      ) : null}

      <ReportSection title="Torneios" icon="timeline-outline" subtitle="Do mais recente ao mais antigo" padded={false}>
        {profile?.lines.length ? (
          profile.lines.map((l, i) => (
            <FadeIn key={l.tournament.id} index={i}>
              <TournamentRow line={l} onPress={() => router.push(`/tournaments/${l.tournament.id}`)} />
            </FadeIn>
          ))
        ) : (
          <Text style={{ padding: 16, color: theme.colors.onSurfaceVariant }}>Ainda não participou de nenhum torneio.</Text>
        )}
      </ReportSection>

      {games.length ? (
        <ReportSection title="Últimos jogos" icon="history">
          <View style={{ gap: 6 }}>
            {games
              .slice(-10)
              .reverse()
              .map((g) => (
                <MatchCard key={g.match.id} match={g.match} players={lookup} dense caption={gameCaption(g)} />
              ))}
          </View>
        </ReportSection>
      ) : null}
    </Screen>
  );
}

function scoreFor(g: PlayerGame, lookup: Record<number, { name: string }>) {
  return `${g.goalsFor} × ${g.goalsAgainst} contra ${lookup[g.opponentId]?.name ?? "?"}`;
}

function opponentText(r: OpponentRecord | null, lookup: Record<number, { name: string }>, kind: "wins" | "losses") {
  if (!r) return "—";
  const n = r[kind];
  return `${lookup[r.opponentId]?.name ?? "?"} · ${n} ${kind === "wins" ? "vitória" : "derrota"}${n > 1 ? "s" : ""} em ${r.played} jogo${r.played > 1 ? "s" : ""}`;
}

function RecordItem({ icon, label, value }: { icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.record}>
      <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {label}
        </Text>
        <Text style={{ fontFamily: F.semibold, color: theme.colors.onSurface }}>{value}</Text>
      </View>
    </View>
  );
}

function TournamentRow({ line: l, onPress }: { line: TournamentLine; onPress: () => void }) {
  const theme = useTheme();
  const finished = l.tournament.status === "finished";
  const pos = l.placement?.position;
  const champion = finished && pos === 1;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`Abrir ${l.tournament.name}`}
      style={({ hovered }: { hovered?: boolean }) => [
        styles.tRow,
        { borderTopColor: theme.colors.outlineVariant },
        hovered && { backgroundColor: theme.colors.surfaceVariant },
      ]}
    >
      <View style={[styles.medal, { backgroundColor: champion ? theme.colors.tertiaryContainer : theme.colors.surfaceVariant }]}>
        <Text style={{ fontSize: finished && pos && MEDALS[pos] ? 22 : 14, fontFamily: F.heavy, color: champion ? trophyGold : theme.colors.onSurfaceVariant }}>
          {finished && pos && MEDALS[pos] ? MEDALS[pos] : pos ? `${pos}º` : "—"}
        </Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.bold, color: theme.colors.onSurface }}>
          {l.tournament.name}
        </Text>
        <Text variant="bodySmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant }}>
          {FORMAT_LABELS[l.format]} · {l.placement?.label ?? "—"} · {formatDate(l.tournament.finished_at ?? l.tournament.started_at)}
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {l.played} jogos · {l.wins}V {l.draws}E {l.losses}D · {l.goalsFor}:{l.goalsAgainst} · {Math.round(l.winRate)}%
        </Text>
      </View>
      {!finished ? <StatusChip status={l.tournament.status} /> : null}
      <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.outline} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  records: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  record: { flexDirection: "row", alignItems: "center", gap: 10, flexGrow: 1, flexBasis: 240 },
  tRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
  medal: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
