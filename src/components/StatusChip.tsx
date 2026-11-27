import { useTheme } from "react-native-paper";
import { STATUS_LABELS, type TournamentStatus } from "@/lib/domain";
import { Tag } from "./Tag";

/** Situação do torneio (etiqueta visual, segura dentro de áreas clicáveis). */
export function StatusChip({ status }: { status: string }) {
  const theme = useTheme();
  const s = status as TournamentStatus;
  const map = {
    draft: { bg: theme.colors.surfaceVariant, fg: theme.colors.onSurfaceVariant, icon: "pencil-outline" },
    active: { bg: theme.colors.primaryContainer, fg: theme.colors.onPrimaryContainer, icon: "whistle" },
    finished: { bg: theme.colors.tertiaryContainer, fg: theme.colors.onTertiaryContainer, icon: "trophy" },
  } as const;
  const c = map[s] ?? map.draft;
  return <Tag label={STATUS_LABELS[s] ?? status} icon={c.icon} background={c.bg} color={c.fg} />;
}
