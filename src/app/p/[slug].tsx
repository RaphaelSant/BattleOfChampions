import { Link, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Button, Chip, Icon, Surface, Text, useTheme } from "react-native-paper";
import { usePublicTournament } from "@/api/members";
import { BracketView } from "@/components/BracketView";
import { MatchCard, type PlayerLookup } from "@/components/MatchCard";
import { Screen } from "@/components/Screen";
import { StandingsTable } from "@/components/StandingsTable";
import { EmptyState, ErrorView, LoadingView } from "@/components/States";
import { StatusChip } from "@/components/StatusChip";
import { type Format, FORMAT_LABELS, type Match, parseSettings } from "@/lib/domain";
import { form } from "@/lib/reports/tournament";
import { computeStandings } from "@/lib/standings";
import { PageTitle } from "@/components/PageTitle";
import { TabBar } from "@/components/TabBar";
import { ReportTab } from "@/components/tournament/ReportTab";
import { trophyGold } from "@/theme";
import { F } from "@/fonts";

type Tab = "standings" | "bracket" | "results" | "report";

/** Página pública (sem login) de um torneio compartilhado. */
export default function PublicTournament() {
  const theme = useTheme();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, isLoading, error, refetch } = usePublicTournament(slug);

  const view = useMemo(() => {
    if (!data) return null;
    const settings = parseSettings(data.tournament.settings as never);
    const format = data.tournament.format as Format;
    const matches = data.matches.map((m) => ({ ...m, tournament_id: data.tournament.id, created_at: "", updated_at: "" })) as Match[];
    const lookup: PlayerLookup = Object.fromEntries(data.players.map((p) => [p.id, p]));
    const ranking = computeStandings(data.players, matches, settings.tiebreakers, {
      win: settings.points_win,
      draw: settings.points_draw,
    });
    const recent = matches
      .filter((m) => m.status === "finished")
      .sort((a, b) => (b.played_at ?? "").localeCompare(a.played_at ?? ""))
      .slice(0, 10);
    const table = matches.filter((m) => m.stage === "league" || m.stage === "group");
    const forms = Object.fromEntries(data.players.map((p) => [p.id, form(table, p.id, 5)]));
    return { settings, format, matches, lookup, ranking, recent, forms };
  }, [data]);

  const [tab, setTab] = useState<Tab | null>(null);

  if (isLoading) return <LoadingView />;
  if (error) return <ErrorView error={error} onRetry={refetch} />;
  if (!data || !view)
    return (
      <Screen>
        <EmptyState
          icon="link-off"
          title="Torneio não encontrado"
          description="O link pode estar errado ou o organizador deixou de compartilhar o torneio."
          action={
            <Link href="/" asChild>
              <Button mode="contained">Ir para o início</Button>
            </Link>
          }
        />
      </Screen>
    );

  const { tournament } = data;
  const hasTable = view.format !== "knockout";
  const hasBracket = view.matches.some((m) => m.stage === "knockout");
  const current: Tab = tab ?? (hasTable ? "standings" : "bracket");
  const champion = tournament.champion_player_id ? view.lookup[tournament.champion_player_id] : null;

  return (
    <Screen edges={["top", "bottom", "left", "right"]}>
      <Stack.Screen options={{ title: tournament.name }} />
      <PageTitle title={tournament.name} />
      <View style={styles.brand}>
        <Image source={require("../../../assets/images/logo.png")} style={{ width: 32, height: 32 }} />
        <Text variant="labelLarge" style={{ color: theme.colors.primary, fontFamily: F.heavy }}>
          Battle of Champions
        </Text>
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="headlineMedium" style={{ fontFamily: F.heavy }}>
          {tournament.name}
        </Text>
        <View style={styles.row}>
          <StatusChip status={tournament.status} />
          <Chip compact icon="shape-outline">
            {FORMAT_LABELS[view.format]}
          </Chip>
          <Chip compact icon="account-group">
            {data.players.length} jogadores
          </Chip>
          <Chip compact icon="refresh">
            Atualiza sozinho
          </Chip>
        </View>
      </View>

      {champion ? (
        <Surface elevation={2} style={[styles.champion, { backgroundColor: theme.colors.tertiaryContainer }]}>
          <Icon source="trophy" size={40} color={trophyGold} />
          <View>
            <Text variant="labelLarge" style={{ color: theme.colors.onTertiaryContainer }}>
              CAMPEÃO
            </Text>
            <Text variant="headlineSmall" style={{ fontFamily: F.heavy, color: theme.colors.onTertiaryContainer }}>
              {champion.name}
            </Text>
          </View>
        </Surface>
      ) : null}

      <TabBar
        value={current}
        onChange={(v) => setTab(v as Tab)}
        items={[
          ...(hasTable ? [{ value: "standings", label: "Classificação", icon: "format-list-numbered" }] : []),
          ...(hasBracket ? [{ value: "bracket", label: "Chaveamento", icon: "tournament" }] : []),
          { value: "report", label: "Relatório", icon: "chart-box-outline" },
          { value: "results", label: "Últimos resultados", icon: "soccer" },
        ]}
      />

      {current === "standings"
        ? Object.entries(view.ranking).map(([label, rows]) => (
            <StandingsTable
              key={label || "geral"}
              title={label ? `Grupo ${label}` : undefined}
              rows={rows}
              qualifyCount={view.format === "groups_knockout" ? view.settings.qualifiers_per_group : 0}
              championId={view.format === "groups_knockout" ? null : tournament.champion_player_id}
              form={view.forms}
            />
          ))
        : null}
      {current === "bracket" ? <BracketView matches={view.matches} players={view.lookup} /> : null}
      {current === "report" ? (
        <ReportTab
          format={view.format}
          settings={view.settings}
          matches={view.matches}
          participants={data.players}
          lookup={view.lookup}
          ranking={view.ranking}
          championId={tournament.champion_player_id}
        />
      ) : null}
      {current === "results" ? (
        view.recent.length ? (
          <View style={{ gap: 8 }}>
            {view.recent.map((m) => (
              <MatchCard key={m.id} match={m} players={view.lookup} caption={m.group_label ? `Grupo ${m.group_label}` : undefined} />
            ))}
          </View>
        ) : (
          <EmptyState icon="soccer" title="Nenhum jogo disputado ainda" />
        )
      ) : null}

      <Surface elevation={0} style={[styles.cta, { backgroundColor: theme.colors.primaryContainer }]}>
        <Text variant="titleMedium" style={{ fontFamily: F.heavy, color: theme.colors.onPrimaryContainer, flex: 1, minWidth: 200 }}>
          Quer organizar o seu campeonato?
        </Text>
        <Link href="/signup" asChild>
          <Button mode="contained">Criar conta grátis</Button>
        </Link>
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  champion: { borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 16 },
  cta: { borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
});
