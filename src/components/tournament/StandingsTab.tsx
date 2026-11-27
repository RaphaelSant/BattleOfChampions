import { View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { PointsChart } from "../PointsChart";
import { StandingsTable } from "../StandingsTable";
import type { TournamentData } from "./context";

export function StandingsTab({ data }: { data: TournamentData }) {
  const theme = useTheme();
  const groups = Object.entries(data.ranking);
  const isGroups = data.format === "groups_knockout";
  const champion = data.tournament.champion_player_id;

  return (
    <View style={{ gap: 16 }}>
      {isGroups ? (
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          Os {data.settings.qualifiers_per_group} primeiros de cada grupo (em destaque) avançam para o mata-mata.
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        {groups.map(([label, rows]) => (
          <View key={label || "geral"} style={{ flexGrow: 1, flexBasis: isGroups ? 420 : "100%", minWidth: 0 }}>
            <StandingsTable
              title={label ? `Grupo ${label}` : undefined}
              rows={rows}
              qualifyCount={isGroups ? data.settings.qualifiers_per_group : 0}
              championId={isGroups ? null : champion}
            />
          </View>
        ))}
      </View>
      {!isGroups && groups[0] ? <PointsChart rows={groups[0][1]} /> : null}
    </View>
  );
}
