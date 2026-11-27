import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Menu, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import type { PlayerGame, ReportMatch } from "@/lib/reports/tournament";
import { feedbackColors } from "@/theme";
import { MatchCard, type PlayerLookup } from "../MatchCard";
import { PlayerAvatar } from "../PlayerAvatar";
import { EmptyState } from "../States";
import { ReportSection } from "./common";

export interface HeadToHeadView<M extends ReportMatch = ReportMatch> {
  winsA: number;
  winsB: number;
  draws: number;
  goalsA: number;
  goalsB: number;
  blocks: { title?: string; games: PlayerGame<M>[] }[];
  /** linha extra abaixo do placar (ex.: quem terminou à frente nos torneios) */
  note?: string;
}

function PlayerSelect({
  label,
  value,
  options,
  exclude,
  onChange,
  players,
}: {
  label: string;
  value: number | null;
  options: { id: number; name: string }[];
  exclude: number | null;
  onChange: (id: number) => void;
  players: PlayerLookup;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = value !== null ? players[value] : undefined;
  return (
    <View style={styles.side}>
      <PlayerAvatar name={current?.name ?? "?"} uri={current?.avatar_url} size={56} />
      <Menu
        visible={open}
        onDismiss={() => setOpen(false)}
        anchor={
          <Button mode="outlined" compact icon="chevron-down" contentStyle={{ flexDirection: "row-reverse" }} onPress={() => setOpen(true)}>
            {current?.name ?? label}
          </Button>
        }
        contentStyle={{ backgroundColor: theme.colors.surface, maxHeight: 360 }}
      >
        {options
          .filter((o) => o.id !== exclude)
          .map((o) => (
            <Menu.Item
              key={o.id}
              title={o.name}
              leadingIcon={o.id === value ? "check" : undefined}
              onPress={() => {
                setOpen(false);
                onChange(o.id);
              }}
            />
          ))}
      </Menu>
    </View>
  );
}

/** Confronto direto entre dois jogadores escolhidos pelo usuário. */
export function HeadToHead<M extends ReportMatch>({
  options,
  players,
  compute,
  initialA = null,
  initialB = null,
  caption,
  title = "Confronto direto",
}: {
  options: { id: number; name: string }[];
  players: PlayerLookup;
  compute: (a: number, b: number) => HeadToHeadView<M>;
  initialA?: number | null;
  initialB?: number | null;
  caption?: (game: PlayerGame<M>) => string;
  title?: string;
}) {
  const theme = useTheme();
  const [a, setA] = useState<number | null>(initialA ?? options[0]?.id ?? null);
  const [b, setB] = useState<number | null>(initialB ?? options.find((o) => o.id !== (initialA ?? options[0]?.id))?.id ?? null);

  const view = a !== null && b !== null && a !== b ? compute(a, b) : null;
  const total = view ? view.winsA + view.winsB + view.draws : 0;
  const tone = (k: keyof typeof feedbackColors) => feedbackColors[k][theme.dark ? "dark" : "light"];

  return (
    <ReportSection title={title} icon="sword-cross" subtitle="Escolha dois jogadores para comparar">
      <View style={{ gap: 16 }}>
        <View style={styles.versus}>
          <PlayerSelect label="Jogador A" value={a} options={options} exclude={b} onChange={setA} players={players} />
          <Text style={[styles.vs, { color: theme.colors.onSurfaceVariant }]}>×</Text>
          <PlayerSelect label="Jogador B" value={b} options={options} exclude={a} onChange={setB} players={players} />
        </View>

        {!view ? null : total === 0 ? (
          <EmptyState icon="sword-cross" title="Ainda não se enfrentaram" description="Nenhum jogo finalizado entre os dois." />
        ) : (
          <>
            <View style={styles.score}>
              <Score value={view.winsA} label="vitórias" color={tone("success")} />
              <Score value={view.draws} label="empates" color={tone("warning")} />
              <Score value={view.winsB} label="vitórias" color={tone("info")} />
            </View>
            {/* barra proporcional V / E / V */}
            <View style={[styles.bar, { backgroundColor: theme.colors.surfaceVariant }]}>
              <View style={{ flex: view.winsA, backgroundColor: tone("success") }} />
              <View style={{ flex: view.draws, backgroundColor: tone("warning") }} />
              <View style={{ flex: view.winsB, backgroundColor: tone("info") }} />
            </View>
            <Text variant="bodyMedium" style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}>
              {total} jogo{total > 1 ? "s" : ""} · gols {view.goalsA} × {view.goalsB}
              {view.note ? ` · ${view.note}` : ""}
            </Text>
            <View style={{ gap: 12 }}>
              {view.blocks.map((block, i) => (
                <View key={i} style={{ gap: 6 }}>
                  {block.title ? (
                    <Text variant="labelLarge" style={{ color: theme.colors.primary, fontFamily: F.displayBold }}>
                      {block.title}
                    </Text>
                  ) : null}
                  {block.games
                    .slice()
                    .reverse()
                    .map((g) => (
                      <MatchCard
                        key={g.match.id}
                        match={{ ...g.match, leg: g.match.leg }}
                        players={players}
                        dense
                        caption={caption?.(g)}
                      />
                    ))}
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </ReportSection>
  );
}

function Score({ value, label, color }: { value: number; label: string; color: string }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <Text style={{ fontFamily: F.heavy, fontSize: 36, lineHeight: 40, color }}>{value}</Text>
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  versus: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
  side: { alignItems: "center", gap: 8, flex: 1, maxWidth: 220 },
  vs: { fontFamily: F.heavy, fontSize: 28 },
  score: { flexDirection: "row", alignItems: "flex-start" },
  bar: { flexDirection: "row", height: 10, borderRadius: 5, overflow: "hidden" },
});
