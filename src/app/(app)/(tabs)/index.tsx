import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, FAB, SegmentedButtons, Surface, Text, useTheme } from "react-native-paper";
import { useProfile } from "@/api/members";
import { useCareerStats } from "@/api/players";
import { type TournamentWithMeta, useTournaments } from "@/api/tournaments";
import { FadeIn, PressableScale, SkeletonCards } from "@/components/motion";
import { PageTitle } from "@/components/PageTitle";
import { Screen } from "@/components/Screen";
import { EmptyState, ErrorView } from "@/components/States";
import { StatusChip } from "@/components/StatusChip";
import { Tag } from "@/components/Tag";
import { F } from "@/fonts";
import { type Format, FORMAT_LABELS, ROLE_LABELS } from "@/lib/domain";
import { useIsWide } from "@/lib/useIsWide";
import { pitchGradient, WIDE_BREAKPOINT } from "@/theme";

type Filter = "active" | "draft" | "finished" | "all";

const FORMAT_ICONS: Record<Format, React.ComponentProps<typeof MaterialCommunityIcons>["name"]> = {
  league_single: "format-list-numbered",
  league_double: "swap-horizontal",
  knockout: "tournament",
  groups_knockout: "view-grid-outline",
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export default function TournamentsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { data, isLoading, error, refetch, isRefetching } = useTournaments();
  const profile = useProfile();
  const career = useCareerStats();
  const [filter, setFilter] = useState<Filter>("all");
  const wide = useIsWide();

  const filtered = useMemo(
    () => (data ?? []).filter((t) => filter === "all" || t.status === filter),
    [data, filter],
  );
  const counts = useMemo(() => {
    const c = { active: 0, draft: 0, finished: 0 };
    for (const t of data ?? []) c[t.status as keyof typeof c]++;
    return c;
  }, [data]);
  const totalPlayers = career.data?.length ?? 0;

  const columns = width >= WIDE_BREAKPOINT + 300 ? 3 : width >= 640 ? 2 : 1;
  const firstName = profile.data?.display_name.split(" ")[0];

  return (
    <Screen
      refreshing={isRefetching}
      onRefresh={refetch}
      overlay={
        // no desktop o botão "Novo torneio" fica na barra lateral
        data?.length && !wide ? (
          <FAB icon="plus" label="Novo torneio" style={styles.fab} onPress={() => router.push("/tournaments/new")} />
        ) : null
      }
    >
      <PageTitle title="Torneios" />
      <FadeIn>
        <LinearGradient
          colors={theme.dark ? pitchGradient.dark : pitchGradient.light}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          {/* linhas do campo, só decoração */}
          <View pointerEvents="none" style={styles.pitchCircle} />
          <View pointerEvents="none" style={styles.pitchLine} />
          <Text style={styles.heroHello}>
            {greeting()}
            {firstName ? `, ${firstName}` : ""}! ⚽
          </Text>
          <Text style={styles.heroSub}>
            {counts.active
              ? `${counts.active} torneio${counts.active > 1 ? "s" : ""} rolando agora.`
              : "Bora montar o próximo campeonato?"}
          </Text>
          <View style={styles.heroStats}>
            <HeroStat icon="whistle" value={counts.active} label="Em andamento" />
            <HeroStat icon="trophy" value={counts.finished} label="Encerrados" />
            <HeroStat icon="account-group" value={totalPlayers} label="No elenco" />
          </View>
        </LinearGradient>
      </FadeIn>

      {isLoading ? (
        <SkeletonCards count={columns * 2} height={170} columns={columns} />
      ) : error ? (
        <ErrorView error={error} onRetry={refetch} />
      ) : !data?.length ? (
        <EmptyState
          icon="trophy-outline"
          title="Nenhum torneio ainda"
          description="Monte seu elenco e crie o primeiro campeonato: pontos corridos, mata-mata ou fase de grupos."
          action={
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              <Button mode="contained" icon="plus" onPress={() => router.push("/tournaments/new")}>
                Criar torneio
              </Button>
              <Button mode="outlined" icon="account-group" onPress={() => router.navigate("/players")}>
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
              { value: "active", label: "Em andamento" },
              { value: "draft", label: "Rascunhos" },
              { value: "finished", label: "Encerrados" },
            ]}
          />
          {filtered.length === 0 ? (
            <EmptyState icon="filter-variant-remove" title="Nada por aqui" description="Nenhum torneio neste filtro." />
          ) : (
            <View style={styles.grid}>
              {filtered.map((t, i) => (
                <FadeIn key={t.id} index={i} style={{ width: `${100 / columns}%`, padding: 6 }}>
                  <TournamentCard t={t} onPress={() => router.push(`/tournaments/${t.id}`)} />
                </FadeIn>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

function HeroStat({
  icon,
  value,
  label,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  value: number;
  label: string;
}) {
  return (
    <View style={styles.heroStat}>
      <MaterialCommunityIcons name={icon} size={18} color="#B6F2C9" />
      <Text style={styles.heroStatValue}>{value}</Text>
      <Text style={styles.heroStatLabel}>{label}</Text>
    </View>
  );
}

function TournamentCard({ t, onPress }: { t: TournamentWithMeta; onPress: () => void }) {
  const theme = useTheme();
  const format = t.format as Format;
  return (
    <PressableScale onPress={onPress} accessibilityRole="link" accessibilityLabel={`Abrir torneio ${t.name}`}>
      <Surface elevation={1} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.cardTop}>
          <View style={[styles.formatIcon, { backgroundColor: theme.colors.primaryContainer }]}>
            <MaterialCommunityIcons name={FORMAT_ICONS[format]} size={22} color={theme.colors.onPrimaryContainer} />
          </View>
          <StatusChip status={t.status} />
        </View>
        <Text variant="titleLarge" numberOfLines={2}>
          {t.name}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {FORMAT_LABELS[format]} · {t.playerCount} jogador{t.playerCount === 1 ? "" : "es"}
        </Text>
        <View style={styles.tags}>
          {t.myRole !== "owner" ? <Tag icon="account-key-outline" label={ROLE_LABELS[t.myRole]} /> : null}
          {t.is_public ? <Tag icon="earth" label="Público" /> : null}
          {t.champion ? (
            <Tag
              icon="trophy"
              label={t.champion.name}
              background={theme.colors.tertiaryContainer}
              color={theme.colors.onTertiaryContainer}
            />
          ) : null}
        </View>
        <View style={styles.open}>
          <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
            Abrir
          </Text>
          <MaterialCommunityIcons name="arrow-right" size={16} color={theme.colors.primary} />
        </View>
      </Surface>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  fab: { position: "absolute", right: 16, bottom: 16 },
  hero: { borderRadius: 24, padding: 20, gap: 4, overflow: "hidden" },
  pitchCircle: {
    position: "absolute",
    right: -40,
    top: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.12)",
  },
  pitchLine: { position: "absolute", right: 50, top: 0, bottom: 0, width: 2, backgroundColor: "rgba(255,255,255,0.08)" },
  heroHello: { color: "#FFFFFF", fontFamily: F.heavy, fontSize: 30, lineHeight: 36 },
  heroSub: { color: "#D7F5E1", fontFamily: F.medium, fontSize: 15 },
  heroStats: { flexDirection: "row", gap: 10, marginTop: 14, flexWrap: "wrap" },
  heroStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroStatValue: { color: "#FFFFFF", fontFamily: F.heavy, fontSize: 20, lineHeight: 24 },
  heroStatLabel: { color: "#D7F5E1", fontFamily: F.semibold, fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  card: { borderRadius: 20, padding: 16, gap: 8, minHeight: 186 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  formatIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  open: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: "auto", alignSelf: "flex-end" },
});

