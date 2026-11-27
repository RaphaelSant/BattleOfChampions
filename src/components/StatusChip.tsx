import { Chip, useTheme } from "react-native-paper";
import { STATUS_LABELS, type TournamentStatus } from "@/lib/domain";

export function StatusChip({ status, compact = true }: { status: string; compact?: boolean }) {
  const theme = useTheme();
  const s = status as TournamentStatus;
  const colors = {
    draft: { bg: theme.colors.surfaceVariant, fg: theme.colors.onSurfaceVariant, icon: "pencil-outline" },
    active: { bg: theme.colors.primaryContainer, fg: theme.colors.onPrimaryContainer, icon: "whistle" },
    finished: { bg: theme.colors.tertiaryContainer, fg: theme.colors.onTertiaryContainer, icon: "trophy" },
  }[s] ?? { bg: theme.colors.surfaceVariant, fg: theme.colors.onSurfaceVariant, icon: "help" };
  return (
    <Chip
      compact={compact}
      icon={colors.icon}
      style={{ backgroundColor: colors.bg, alignSelf: "flex-start" }}
      textStyle={{ color: colors.fg }}
    >
      {STATUS_LABELS[s] ?? status}
    </Chip>
  );
}
