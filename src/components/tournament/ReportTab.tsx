import { useMemo } from "react";
import { View } from "react-native";
import type { Format, TournamentSettings } from "@/lib/domain";
import { knockoutRoundName } from "@/lib/domain";
import {
  evolution,
  headToHead,
  highlights,
  knockoutPaths,
  placements,
  type ReportMatch,
  type ReportPlayer,
} from "@/lib/reports/tournament";
import type { RankedRow } from "@/lib/standings";
import type { PlayerLookup } from "../MatchCard";
import { PointsChart } from "../PointsChart";
import { EvolutionChart } from "../reports/EvolutionChart";
import { HeadToHead } from "../reports/HeadToHead";
import { HighlightCards } from "../reports/HighlightCards";
import { KnockoutPaths } from "../reports/KnockoutPaths";
import { EmptyState } from "../States";

export interface ReportInput {
  format: Format;
  settings: TournamentSettings;
  matches: ReportMatch[];
  participants: ReportPlayer[];
  lookup: PlayerLookup;
  ranking: Record<string, RankedRow[]>;
  championId: number | null;
}

/**
 * Relatório do torneio: destaques, evolução, caminho no mata-mata e confronto direto.
 * Recebe dados já montados, então serve tanto para a tela logada quanto para a página pública.
 */
export function ReportTab({ format, settings, matches, participants, lookup, ranking, championId }: ReportInput) {
  const report = useMemo(() => {
    const places = placements(format, matches, ranking);
    const at = (pos: number) => [...places].find(([, p]) => p.position === pos)?.[0] ?? null;
    const ko = matches.filter((m) => m.stage === "knockout");
    const totalRounds = ko.length ? Math.max(...ko.map((m) => m.round)) + 1 : 0;
    return {
      highlights: highlights(matches),
      champion: championId ?? (places.get(at(1) ?? -1)?.label === "Campeão" ? at(1) : null),
      // vice só com o torneio encerrado (pontos corridos) ou com a final decidida (mata-mata)
      vice: championId || places.get(at(2) ?? -1)?.label === "Vice" ? at(2) : null,
      evolutions:
        format === "knockout"
          ? []
          : evolution(matches, participants, settings.tiebreakers, { win: settings.points_win, draw: settings.points_draw }),
      paths: knockoutPaths(matches),
      totalRounds,
    };
  }, [format, settings, matches, participants, ranking, championId]);

  if (!report.highlights.games) {
    return (
      <EmptyState
        icon="chart-box-outline"
        title="Relatório ainda vazio"
        description="Os destaques e gráficos aparecem assim que os primeiros resultados forem lançados."
      />
    );
  }

  const options = participants.map((p) => ({ id: p.id, name: p.name })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const tableFormat = format === "league_single" || format === "league_double";
  // ida e volta: a primeira metade das rodadas é o 1º turno (mesma regra da aba Jogos)
  const tableRounds = matches.filter((m) => m.stage === "league" || m.stage === "group");
  const perTurn = tableRounds.length ? (Math.max(...tableRounds.map((m) => m.round)) + 1) / 2 : 0;

  return (
    <View style={{ gap: 16 }}>
      <HighlightCards highlights={report.highlights} players={lookup} championId={report.champion} viceId={report.vice} />
      {report.evolutions.length ? <EvolutionChart evolutions={report.evolutions} players={lookup} /> : null}
      {tableFormat && ranking[""] ? <PointsChart rows={ranking[""]} /> : null}
      <KnockoutPaths paths={report.paths} players={lookup} />
      <HeadToHead
        options={options}
        players={lookup}
        initialA={report.champion ?? undefined}
        compute={(a, b) => {
          const h = headToHead(matches, a, b);
          return { ...h, blocks: [{ games: h.games }] };
        }}
        caption={(g) =>
          g.match.stage === "knockout"
            ? `${knockoutRoundName(g.match.round, report.totalRounds)}${g.match.leg === 2 ? " · volta" : ""}`
            : g.match.stage === "third_place"
              ? "Disputa de 3º lugar"
              : `${g.match.group_label ? `Grupo ${g.match.group_label} · ` : ""}${
                  format === "league_double" ? (g.match.round < perTurn ? "1º turno · " : "2º turno · ") : ""
                }Rodada ${g.match.round + 1}`
        }
      />
    </View>
  );
}
