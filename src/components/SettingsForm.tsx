import { StyleSheet, View } from "react-native";
import { HelperText, SegmentedButtons, Switch, Text, useTheme } from "react-native-paper";
import type { Format, TournamentSettings } from "@/lib/domain";
import { validateGroupsSetup } from "@/lib/fixtures/groups";
import { canHaveThirdPlace } from "@/lib/fixtures/knockout";
import { F } from "@/fonts";

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, minWidth: 180 }}>
        <Text variant="bodyLarge" style={{ fontFamily: F.semibold }}>
          {label}
        </Text>
        {hint ? (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {hint}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Regras do torneio de acordo com o formato. */
export function SettingsForm({
  format,
  value,
  onChange,
  playerCount,
}: {
  format: Format;
  value: TournamentSettings;
  onChange: (v: TournamentSettings) => void;
  playerCount: number;
}) {
  const set = <K extends keyof TournamentSettings>(k: K, v: TournamentSettings[K]) => onChange({ ...value, [k]: v });
  const hasLeague = format !== "knockout";
  const hasKnockout = format === "knockout" || format === "groups_knockout";
  const qualifiers = format === "groups_knockout" ? value.groups_count * value.qualifiers_per_group : playerCount;
  const groupsCheck =
    format === "groups_knockout" && playerCount > 0
      ? validateGroupsSetup(playerCount, value.groups_count, value.qualifiers_per_group)
      : { ok: true };

  return (
    <View style={{ gap: 16 }}>
      {hasLeague ? (
        <>
          <Row label="Pontos por vitória">
            <SegmentedButtons
              style={styles.seg}
              density="small"
              value={String(value.points_win)}
              onValueChange={(v) => set("points_win", Number(v))}
              buttons={[2, 3].map((n) => ({ value: String(n), label: String(n) }))}
            />
          </Row>
          <Row label="Pontos por empate">
            <SegmentedButtons
              style={styles.seg}
              density="small"
              value={String(value.points_draw)}
              onValueChange={(v) => set("points_draw", Number(v))}
              buttons={[0, 1].map((n) => ({ value: String(n), label: String(n) }))}
            />
          </Row>
          <Row label="Primeiro critério de desempate" hint="Depois dele: saldo, gols pró e confronto direto.">
            <SegmentedButtons
              style={styles.segWide}
              density="small"
              value={value.tiebreakers[0]}
              onValueChange={(v) => {
                const first = v as TournamentSettings["tiebreakers"][number];
                const rest = (["wins", "goal_difference", "goals_for", "head_to_head"] as const).filter((t) => t !== first);
                set("tiebreakers", [first, ...rest]);
              }}
              buttons={[
                { value: "wins", label: "Vitórias" },
                { value: "goal_difference", label: "Saldo" },
                { value: "head_to_head", label: "Confronto" },
              ]}
            />
          </Row>
        </>
      ) : null}

      {format === "groups_knockout" ? (
        <>
          <Row label="Número de grupos">
            <SegmentedButtons
              style={styles.segWide}
              density="small"
              value={String(value.groups_count)}
              onValueChange={(v) => set("groups_count", Number(v))}
              buttons={[2, 4, 8].map((n) => ({ value: String(n), label: String(n) }))}
            />
          </Row>
          <Row label="Classificados por grupo">
            <SegmentedButtons
              style={styles.seg}
              density="small"
              value={String(value.qualifiers_per_group)}
              onValueChange={(v) => set("qualifiers_per_group", Number(v))}
              buttons={[1, 2].map((n) => ({ value: String(n), label: String(n) }))}
            />
          </Row>
          {!groupsCheck.ok ? (
            <HelperText type="error" visible>
              {groupsCheck.message}
            </HelperText>
          ) : null}
        </>
      ) : null}

      {hasKnockout ? (
        <>
          <Row label="Jogos do mata-mata" hint="A final é sempre em jogo único.">
            <SegmentedButtons
              style={styles.segWide}
              density="small"
              value={String(value.knockout_legs)}
              onValueChange={(v) => set("knockout_legs", Number(v) as 1 | 2)}
              buttons={[
                { value: "1", label: "Jogo único" },
                { value: "2", label: "Ida e volta" },
              ]}
            />
          </Row>
          <Row
            label="Disputa de 3º lugar"
            hint={canHaveThirdPlace(qualifiers) ? undefined : "Disponível a partir de 4 classificados sem folga na semifinal."}
          >
            <Switch
              value={value.third_place && canHaveThirdPlace(qualifiers)}
              disabled={!canHaveThirdPlace(qualifiers)}
              onValueChange={(v) => set("third_place", v)}
            />
          </Row>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap", justifyContent: "space-between" },
  seg: { minWidth: 120 },
  segWide: { minWidth: 240 },
});
