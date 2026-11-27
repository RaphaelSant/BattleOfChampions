import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Chip, Text, useTheme } from "react-native-paper";
import { useLiveTournament } from "@/api/tournaments";
import { BracketView } from "@/components/BracketView";
import { Screen } from "@/components/Screen";
import { ScoreDialog } from "@/components/ScoreDialog";
import { EmptyState, ErrorView, LoadingView } from "@/components/States";
import { StatusChip } from "@/components/StatusChip";
import { useTournamentData } from "@/components/tournament/context";
import { DraftPanel } from "@/components/tournament/DraftPanel";
import { ManageTab } from "@/components/tournament/ManageTab";
import { MatchesTab } from "@/components/tournament/MatchesTab";
import { PhaseBanner } from "@/components/tournament/PhaseBanner";
import { StandingsTab } from "@/components/tournament/StandingsTab";
import { FORMAT_LABELS, type Match, ROLE_LABELS } from "@/lib/domain";

type Tab = "matches" | "standings" | "bracket" | "manage";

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

  if (isLoading) return <LoadingView />;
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
    { value: "manage", label: data.isOwner ? "Gerenciar" : "Organizadores", icon: "cog-outline" },
  ];

  const allKo = data.matches.filter((m) => m.stage === "knockout");
  const lastRound = allKo.length ? Math.max(...allKo.map((m) => m.round)) : -1;
  const canScore = data.canEdit && tournament.status === "active";

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <Stack.Screen options={{ title: tournament.name }} />

      <View style={{ gap: 8 }}>
        <Text variant="headlineSmall" style={{ fontWeight: "900" }}>
          {tournament.name}
        </Text>
        <View style={styles.meta}>
          <StatusChip status={tournament.status} />
          <Chip compact icon="shape-outline">
            {FORMAT_LABELS[data.format]}
          </Chip>
          <Chip compact icon="account-group">
            {data.participants.length} jogadores
          </Chip>
          {!data.isOwner ? (
            <Chip compact icon="account-key-outline">
              {ROLE_LABELS[data.myRole]}
            </Chip>
          ) : null}
        </View>
      </View>

      <PhaseBanner data={data} />

      {isDraft && tab !== "manage" ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            <Chip selected icon="pencil-outline">
              Preparação
            </Chip>
            <Chip icon="cog-outline" onPress={() => changeTab("manage")}>
              {data.isOwner ? "Gerenciar" : "Organizadores"}
            </Chip>
          </ScrollView>
          <DraftPanel data={data} />
        </>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {(isDraft ? [{ value: "matches" as Tab, label: "Preparação", icon: "pencil-outline" }, tabs[tabs.length - 1]] : tabs).map(
              (t) => (
                <Chip
                  key={t.value}
                  icon={t.icon}
                  selected={tab === t.value}
                  showSelectedOverlay
                  onPress={() => changeTab(t.value)}
                  style={tab === t.value ? { backgroundColor: theme.colors.secondaryContainer } : undefined}
                >
                  {t.label}
                </Chip>
              ),
            )}
          </ScrollView>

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
  meta: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tabs: { gap: 8, paddingVertical: 2 },
});
