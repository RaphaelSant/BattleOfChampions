import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Chip, FAB, Icon, SegmentedButtons, Surface, Text, useTheme } from "react-native-paper";
import { useProfile } from "@/api/members";
import { type TournamentWithMeta, useTournaments } from "@/api/tournaments";
import { Screen } from "@/components/Screen";
import { EmptyState, ErrorView, LoadingView } from "@/components/States";
import { StatusChip } from "@/components/StatusChip";
import { type Format, FORMAT_LABELS, ROLE_LABELS } from "@/lib/domain";
import { WIDE_BREAKPOINT } from "@/theme";

type Filter = "active" | "draft" | "finished" | "all";

const FORMAT_ICONS: Record<Format, string> = {
  league_single: "format-list-numbered",
  league_double: "swap-horizontal",
  knockout: "tournament",
  groups_knockout: "view-grid-outline",
};

export default function TournamentsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { data, isLoading, error, refetch, isRefetching } = useTournaments();
  const profile = useProfile();
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(
    () => (data ?? []).filter((t) => filter === "all" || t.status === filter),
    [data, filter],
  );
  const counts = useMemo(() => {
    const c = { active: 0, draft: 0, finished: 0 };
    for (const t of data ?? []) c[t.status as keyof typeof c]++;
    return c;
  }, [data]);

  const columns = width >= WIDE_BREAKPOINT + 300 ? 3 : width >= 640 ? 2 : 1;

  return (
    <Screen
      refreshing={isRefetching}
      onRefresh={refetch}
      overlay={
        <FAB
          icon="plus"
          label="Novo torneio"
          style={styles.fab}
          onPress={() => router.push("/tournaments/new")}
        />
      }
    >
      <View style={{ gap: 4 }}>
        <Text variant="headlineSmall" style={{ fontWeight: "800" }}>
          Olá{profile.data ? `, ${profile.data.display_name.split(" ")[0]}` : ""}! 👋
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {counts.active
            ? `Você tem ${counts.active} torneio${counts.active > 1 ? "s" : ""} em andamento.`
            : "Crie um torneio e convide a galera."}
        </Text>
      </View>

      {isLoading ? (
        <LoadingView />
      ) : error ? (
        <ErrorView error={error} onRetry={refetch} />
      ) : !data?.length ? (
        <EmptyState
          icon="trophy-outline"
          title="Nenhum torneio ainda"
          description="Monte seu elenco de jogadores e crie o primeiro campeonato: pontos corridos, mata-mata ou fase de grupos."
          action={
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              <Button mode="contained" icon="plus" onPress={() => router.push("/tournaments/new")}>
                Criar torneio
              </Button>
              <Button mode="outlined" icon="account-group" onPress={() => router.push("/players")}>
                Montar elenco
              </Button>
            </View>
          }
        />
      ) : (
        <>
          <SegmentedButtons
            value={filter}
            onValueChange={(v) => setFilter(v as Filter)}
            density="small"
            buttons={[
              { value: "all", label: "Todos" },
              { value: "active", label: `Em andamento${counts.active ? ` (${counts.active})` : ""}` },
              { value: "draft", label: "Rascunhos" },
              { value: "finished", label: "Encerrados" },
            ]}
          />
          {filtered.length === 0 ? (
            <EmptyState icon="filter-variant-remove" title="Nada por aqui" description="Nenhum torneio neste filtro." />
          ) : (
            <View style={styles.grid}>
              {filtered.map((t) => (
                <View key={t.id} style={{ width: `${100 / columns}%`, padding: 6 }}>
                  <TournamentCard t={t} onPress={() => router.push(`/tournaments/${t.id}`)} />
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

function TournamentCard({ t, onPress }: { t: TournamentWithMeta; onPress: () => void }) {
  const theme = useTheme();
  const format = t.format as Format;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
      <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.cardTop}>
          <View style={[styles.formatIcon, { backgroundColor: theme.colors.primaryContainer }]}>
            <Icon source={FORMAT_ICONS[format]} size={22} color={theme.colors.onPrimaryContainer} />
          </View>
          <StatusChip status={t.status} />
        </View>
        <Text variant="titleMedium" numberOfLines={2} style={{ fontWeight: "800" }}>
          {t.name}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {FORMAT_LABELS[format]} · {t.playerCount} jogador{t.playerCount === 1 ? "" : "es"}
        </Text>
        <View style={styles.chips}>
          {t.myRole !== "owner" ? (
            <Chip compact icon="account-key-outline">
              {ROLE_LABELS[t.myRole]}
            </Chip>
          ) : null}
          {t.is_public ? (
            <Chip compact icon="earth">
              Público
            </Chip>
          ) : null}
          {t.champion ? (
            <Chip
              compact
              icon="trophy"
              style={{ backgroundColor: theme.colors.tertiaryContainer }}
              textStyle={{ color: theme.colors.onTertiaryContainer }}
            >
              {t.champion.name}
            </Chip>
          ) : null}
        </View>
      </Surface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: { position: "absolute", right: 16, bottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  card: { borderRadius: 18, padding: 16, gap: 8, minHeight: 168 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  formatIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: "auto" },
});
