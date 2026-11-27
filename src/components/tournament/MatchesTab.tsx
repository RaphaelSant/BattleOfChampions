import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ProgressBar, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { knockoutRoundName, type Match } from "@/lib/domain";
import { MatchCard } from "../MatchCard";
import { FadeIn } from "../motion";
import { ScoreDialog } from "../ScoreDialog";
import { EmptyState } from "../States";
import type { TournamentData } from "./context";
import { F } from "@/fonts";

type Filter = "pending" | "finished" | "all";

interface Section {
  key: string;
  title: string;
  matches: Match[];
}

function buildSections(data: TournamentData, list: Match[]): Section[] {
  const sections: Section[] = [];
  const league = list.filter((m) => m.stage === "league" || m.stage === "group");
  // ida e volta: a primeira metade das rodadas é o 1º turno
  const leagueRounds = data.groupMatches.length ? Math.max(...data.groupMatches.map((m) => m.round)) + 1 : 0;
  const perTurn = leagueRounds / 2;

  const byRound = new Map<number, Match[]>();
  for (const m of league) byRound.set(m.round, [...(byRound.get(m.round) ?? []), m]);
  for (const [round, ms] of [...byRound.entries()].sort((a, b) => a[0] - b[0])) {
    const turno = data.format === "league_double" ? (round < perTurn ? "1º turno · " : "2º turno · ") : "";
    sections.push({
      key: `l${round}`,
      title: `${turno}Rodada ${round + 1}`,
      matches: ms.sort((a, b) => (a.group_label ?? "").localeCompare(b.group_label ?? "") || a.position - b.position),
    });
  }

  const ko = list.filter((m) => m.stage === "knockout");
  const allKo = data.matches.filter((m) => m.stage === "knockout");
  const totalRounds = allKo.length ? Math.max(...allKo.map((m) => m.round)) + 1 : 0;
  const koRounds = new Map<number, Match[]>();
  for (const m of ko) koRounds.set(m.round, [...(koRounds.get(m.round) ?? []), m]);
  for (const [round, ms] of [...koRounds.entries()].sort((a, b) => a[0] - b[0])) {
    if (round === totalRounds - 1) {
      const third = list.filter((m) => m.stage === "third_place");
      if (third.length) sections.push({ key: "third", title: "Disputa de 3º lugar", matches: third });
    }
    sections.push({
      key: `k${round}`,
      title: knockoutRoundName(round, totalRounds),
      matches: ms.sort((a, b) => a.position - b.position || a.leg - b.leg),
    });
  }
  return sections;
}

export function MatchesTab({ data }: { data: TournamentData }) {
  const theme = useTheme();
  // abre em "Pendentes" só se houver algum; senão mostra todos
  const [filter, setFilter] = useState<Filter>(() =>
    data.matches.some((m) => m.status !== "finished" && m.home_player_id !== null && m.away_player_id !== null)
      ? "pending"
      : "all",
  );
  const [editing, setEditing] = useState<Match | null>(null);

  const playable = data.matches.filter((m) => m.home_player_id !== null || m.away_player_id !== null);
  const done = data.matches.filter((m) => m.status === "finished").length;
  const filtered = useMemo(
    () =>
      playable.filter((m) =>
        filter === "all" ? true : filter === "finished" ? m.status === "finished" : m.status !== "finished",
      ),
    [playable, filter],
  );
  const sections = useMemo(() => buildSections(data, filtered), [data, filtered]);

  const editable = data.canEdit && data.tournament.status === "active";
  const allKo = data.matches.filter((m) => m.stage === "knockout");
  const lastRound = allKo.length ? Math.max(...allKo.map((m) => m.round)) : -1;
  const hasLegs = (m: Match) =>
    m.stage === "knockout" && data.matches.some((x) => x.stage === "knockout" && x.round === m.round && x.position === m.position && x.leg === 2);

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <View style={styles.progressRow}>
          <Text variant="labelLarge">Progresso</Text>
          <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
            {done} de {data.matches.length} jogos
          </Text>
        </View>
        <ProgressBar progress={data.matches.length ? done / data.matches.length : 0} style={styles.progress} />
      </View>

      <SegmentedButtons
        value={filter}
        onValueChange={(v) => setFilter(v as Filter)}
        density="small"
        buttons={[
          { value: "pending", label: "Pendentes", icon: "clock-outline" },
          { value: "finished", label: "Finalizados", icon: "check" },
          { value: "all", label: "Todos" },
        ]}
      />

      {!sections.length ? (
        <EmptyState
          icon={filter === "pending" ? "check-all" : "soccer"}
          title={filter === "pending" ? "Nenhum jogo pendente" : "Nenhum jogo aqui"}
          description={filter === "pending" ? "Todos os jogos disponíveis já têm resultado." : undefined}
        />
      ) : (
        sections.map((s, i) => (
          <FadeIn key={s.key} index={i} style={{ gap: 8 }}>
            <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.primary }]}>
              {s.title}
            </Text>
            <View style={styles.grid}>
              {s.matches.map((m) => (
                <View key={m.id} style={styles.cell}>
                  <MatchCard
                    match={m}
                    players={data.lookup}
                    caption={[
                      m.group_label ? `Grupo ${m.group_label}` : null,
                      hasLegs(m) ? (m.leg === 1 ? "Ida" : "Volta") : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || undefined}
                    onPress={editable ? () => setEditing(m) : undefined}
                  />
                </View>
              ))}
            </View>
          </FadeIn>
        ))
      )}

      {!editable && data.tournament.status === "active" ? (
        <Text variant="bodySmall" style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}>
          Você está como visualizador: só organizadores e editores lançam placares.
        </Text>
      ) : null}

      <ScoreDialog
        match={editing}
        siblings={data.matches}
        players={data.lookup}
        isFinalRound={!!editing && editing.stage === "knockout" && editing.round === lastRound}
        onDismiss={() => setEditing(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: "row", justifyContent: "space-between" },
  progress: { height: 8, borderRadius: 4 },
  sectionTitle: { fontFamily: F.heavy, textTransform: "uppercase", letterSpacing: 0.6 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  cell: { padding: 4, flexGrow: 1, flexBasis: 340, maxWidth: "100%" },
});
