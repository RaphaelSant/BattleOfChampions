import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Text, useTheme } from "react-native-paper";
import { useLiveTournament } from "@/api/tournaments";
import { BracketView } from "@/components/BracketView";
import { Screen } from "@/components/Screen";
import { PageTitle } from "@/components/PageTitle";
import { ScoreDialog } from "@/components/ScoreDialog";
import { FadeIn, Skeleton, SkeletonCards } from "@/components/motion";
import { EmptyState, ErrorView } from "@/components/States";
import { Tag } from "@/components/Tag";
import { TabBar } from "@/components/TabBar";
import { StatusChip } from "@/components/StatusChip";
import { useTournamentData } from "@/components/tournament/context";
import { DraftPanel } from "@/components/tournament/DraftPanel";
import { ManageTab } from "@/components/tournament/ManageTab";
import { MatchesTab } from "@/components/tournament/MatchesTab";
import { PhaseBanner } from "@/components/tournament/PhaseBanner";
import { ReportTab } from "@/components/tournament/ReportTab";
import { StandingsTab } from "@/components/tournament/StandingsTab";
import { FORMAT_LABELS, type Match, ROLE_LABELS } from "@/lib/domain";
import { F } from "@/fonts";
import { pitchGradient } from "@/theme";

type Tab = "matches" | "standings" | "bracket" | "report" | "manage";

export default function TournamentScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const id = Number(params.id);
  const { data, isLoading, error, refetch, isRefetching } = useTournamentData(id);
  const [requestedTab, setTab] = useState<Tab>(params.tab ?? "matches");
  const [editing, setEditing] = useState<Match | null>(null);
  useLiveTournament(id);

  const hasTable = data && data.format !== "knockout";
  const hasBracket = data && (data.format === "knockout" || data.knockoutMatches.length > 0);

  // aba coerente com o formato (ex.: mata-mata não tem classificação)
  const tab: Tab =
    data && ((requestedTab === "standings" && !hasTable) || (requestedTab === "bracket" && !hasBracket))
      ? "matches"
      : requestedTab;

  const changeTab = (t: Tab) => {
    setTab(t);
    router.setParams({ tab: t });
  };

  if (isLoading)
    return (
      <Screen>
        <Skeleton height={150} radius={24} />
        <Skeleton height={40} width={320} radius={20} />
        <SkeletonCards count={4} height={72} />
      </Screen>
    );
  if (error || !data)
    return (
      <Screen>
        <ErrorView error={error ?? "Torneio não encontrado."} onRetry={refetch} />
      </Screen>
    );

  const { tournament } = data;
  const isDraft = tournament.status === "draft";
  const tabs: { value: Tab; label: string; icon: string }[] = [
    { value: "matches", label: "Jogos", icon: "soccer" },
    ...(hasTable ? [{ value: "standings" as Tab, label: "Classificação", icon: "format-list-numbered" }] : []),
    ...(hasBracket ? [{ value: "bracket" as Tab, label: "Chaveamento", icon: "tournament" }] : []),
    { value: "report", label: "Relatório", icon: "chart-box-outline" },
    { value: "manage", label: data.isOwner ? "Gerenciar" : "Organizadores", icon: "cog-outline" },
  ];

  const allKo = data.matches.filter((m) => m.stage === "knockout");
  const lastRound = allKo.length ? Math.max(...allKo.map((m) => m.round)) : -1;
  const canScore = data.canEdit && tournament.status === "active";

  return (
    <Screen
      refreshing={isRefetching}
      onRefresh={refetch}
      top={
        <>
          <FadeIn>
            <LinearGradient
              colors={theme.dark ? pitchGradient.dark : pitchGradient.light}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <View pointerEvents="none" style={styles.heroCircle} />
              <Text style={styles.heroTitle} numberOfLines={2}>
                {tournament.name}
              </Text>
              <View style={styles.meta}>
                <StatusChip status={tournament.status} />
                <Tag icon="shape-outline" label={FORMAT_LABELS[data.format]} background="rgba(255,255,255,0.16)" color="#FFFFFF" />
                <Tag icon="account-group" label={`${data.participants.length} jogadores`} background="rgba(255,255,255,0.16)" color="#FFFFFF" />
                {!data.isOwner ? (
                  <Tag icon="account-key-outline" label={ROLE_LABELS[data.myRole]} background="rgba(255,255,255,0.16)" color="#FFFFFF" />
                ) : null}
              </View>
              {tournament.status === "active" && data.matches.length ? (
                <View style={styles.heroProgress}>
                  <View style={[styles.heroProgressFill, { width: `${(data.matches.filter((m) => m.status === "finished").length / data.matches.length) * 100}%` }]} />
                </View>
              ) : null}
            </LinearGradient>
          </FadeIn>

          <PhaseBanner data={data} />
        </>
      }
      sticky={
        <TabBar
          value={tab}
          onChange={(v) => changeTab(v as Tab)}
          items={isDraft ? [{ value: "matches", label: "Preparação", icon: "pencil-outline" }, tabs[tabs.length - 1]] : tabs}
        />
      }
    >
      <Stack.Screen options={{ title: tournament.name }} />
      <PageTitle title={tournament.name} />

      {isDraft && tab !== "manage" ? (
        <DraftPanel data={data} />
      ) : (
        <>
          {tab === "matches" ? <MatchesTab data={data} /> : null}
          {tab === "standings" ? <StandingsTab data={data} /> : null}
          {tab === "bracket" ? (
            data.knockoutMatches.length ? (
              <BracketView
                matches={data.matches}
                players={data.lookup}
                onPressMatch={canScore ? (m) => setEditing(m) : undefined}
              />
            ) : (
              <EmptyState icon="tournament" title="Mata-mata ainda não gerado" description="Ele aparece quando a fase de grupos terminar." />
            )
          ) : null}
          {tab === "report" ? (
            <ReportTab
              format={data.format}
              settings={data.settings}
              matches={data.matches}
              participants={data.participants}
              lookup={data.lookup}
              ranking={data.ranking}
              championId={tournament.champion_player_id}
            />
          ) : null}
          {tab === "manage" ? <ManageTab data={data} /> : null}
        </>
      )}

      <ScoreDialog
        match={editing}
        siblings={data.matches}
        players={data.lookup}
        isFinalRound={!!editing && editing.stage === "knockout" && editing.round === lastRound}
        onDismiss={() => setEditing(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: 20, gap: 12, overflow: "hidden" },
  heroCircle: {
    position: "absolute",
    right: -50,
    bottom: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.12)",
  },
  heroTitle: { color: "#FFFFFF", fontFamily: F.heavy, fontSize: 32, lineHeight: 36 },
  meta: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  heroProgress: { height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.18)", overflow: "hidden" },
  heroProgressFill: { height: 6, borderRadius: 3, backgroundColor: "#5FD38D" },
});
