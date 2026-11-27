import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { useCareerReports } from "@/api/stats";
import { PageTitle } from "@/components/PageTitle";
import { CareerRanking } from "@/components/reports/CareerRanking";
import { ChampionsGallery } from "@/components/reports/ChampionsGallery";
import { formatDate, StatTile, tileGrid } from "@/components/reports/common";
import { HeadToHead } from "@/components/reports/HeadToHead";
import { Screen } from "@/components/Screen";
import { SkeletonCards } from "@/components/motion";
import { EmptyState, ErrorView } from "@/components/States";
import { TabBar } from "@/components/TabBar";
import { F } from "@/fonts";
import { championsGallery, rivalry } from "@/lib/reports/career";
import { highlights } from "@/lib/reports/tournament";
import { useIsWide } from "@/lib/useIsWide";

type Tab = "ranking" | "rivalries" | "champions";

export default function StatsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const wide = useIsWide();
  const params = useLocalSearchParams<{ tab?: Tab; a?: string }>();
  // a aba vem da URL (permite links diretos, ex.: perfil do jogador → rivalidades)
  const tab: Tab = params.tab ?? "ranking";
  const { summaries, lookup, isLoading, error, refetch, isRefetching } = useCareerReports();

  const overview = useMemo(() => {
    if (!summaries) return null;
    const h = highlights(summaries.flatMap((s) => s.matches));
    return {
      finished: summaries.filter((s) => s.tournament.status === "finished").length,
      active: summaries.filter((s) => s.tournament.status === "active").length,
      games: h.games,
      goals: h.totalGoals,
      avg: h.avgGoals,
      gallery: championsGallery(summaries),
    };
  }, [summaries]);

  // só jogadores que já participaram de algum torneio
  const options = useMemo(() => {
    if (!summaries) return [];
    const ids = new Set(summaries.flatMap((s) => s.playerIds));
    return [...ids]
      .map((id) => ({ id, name: lookup[id]?.name ?? "?" }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [summaries, lookup]);

  const initialA = params.a ? Number(params.a) : null;

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <PageTitle title="Estatísticas" />
      <View style={{ gap: 4 }}>
        {wide ? (
          <Text variant="headlineSmall" style={{ fontFamily: F.heavy }}>
            Estatísticas
          </Text>
        ) : null}
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          Números do seu elenco somando todos os torneios.
        </Text>
      </View>

      {isLoading ? (
        <SkeletonCards count={4} height={90} columns={2} />
      ) : error ? (
        <ErrorView error={error} onRetry={refetch} />
      ) : !summaries?.length || !overview ? (
        <EmptyState
          icon="chart-line"
          title="Ainda sem estatísticas"
          description="Elas aparecem quando você iniciar o primeiro torneio e lançar resultados."
          action={
            <Button mode="contained" icon="plus" onPress={() => router.push("/tournaments/new")}>
              Criar torneio
            </Button>
          }
        />
      ) : (
        <>
          <View style={tileGrid}>
            <StatTile icon="trophy" label="Encerrados" value={overview.finished} highlight={overview.finished > 0} />
            <StatTile icon="whistle" label="Em andamento" value={overview.active} />
            <StatTile icon="soccer-field" label="Jogos" value={overview.games} />
            <StatTile icon="soccer" label="Gols" value={overview.goals} caption={`${overview.avg.toFixed(1).replace(".", ",")} por jogo`} />
          </View>

          <TabBar
            value={tab}
            onChange={(v) => router.setParams({ tab: v })}
            items={[
              { value: "ranking", label: "Ranking", icon: "podium" },
              { value: "rivalries", label: "Rivalidades", icon: "sword-cross" },
              { value: "champions", label: "Campeões", icon: "trophy-variant-outline" },
            ]}
          />

          {tab === "ranking" ? (
            <CareerRanking summaries={summaries} players={lookup} onOpenPlayer={(id) => router.push(`/players/${id}`)} />
          ) : null}

          {tab === "rivalries" ? (
            options.length < 2 ? (
              <EmptyState icon="sword-cross" title="Poucos jogadores" description="É preciso ao menos dois jogadores com jogos disputados." />
            ) : (
              <HeadToHead
                key={initialA ?? "none"}
                title="Rivalidade"
                options={options}
                players={lookup}
                initialA={initialA}
                compute={(a, b) => {
                  const r = rivalry(summaries, a, b);
                  const na = lookup[a]?.name ?? "A";
                  const nb = lookup[b]?.name ?? "B";
                  return {
                    ...r,
                    blocks: r.byTournament.map((x) => ({
                      title: `${x.tournament.name} · ${formatDate(x.tournament.finished_at ?? x.tournament.started_at)}`,
                      games: x.games,
                    })),
                    note:
                      r.aheadA + r.aheadB > 0
                        ? `terminou à frente: ${na} ${r.aheadA} × ${r.aheadB} ${nb}`
                        : undefined,
                  };
                }}
              />
            )
          ) : null}

          {tab === "champions" ? (
            <ChampionsGallery entries={overview.gallery} players={lookup} onOpen={(id) => router.push(`/tournaments/${id}`)} />
          ) : null}
        </>
      )}
    </Screen>
  );
}
