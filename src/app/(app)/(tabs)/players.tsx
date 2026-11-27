import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Dialog,
  FAB,
  HelperText,
  IconButton,
  List,
  Menu,
  Portal,
  Searchbar,
  Surface,
  Switch,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import {
  useArchivePlayer,
  useCareerStats,
  useCreatePlayers,
  useDeletePlayer,
  usePlayers,
} from "@/api/players";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerDialog } from "@/components/PlayerDialog";
import { PageTitle } from "@/components/PageTitle";
import { Screen } from "@/components/Screen";
import { FadeIn, SkeletonCards } from "@/components/motion";
import { EmptyState, ErrorView } from "@/components/States";
import type { Player } from "@/lib/domain";
import { useIsWide } from "@/lib/useIsWide";
import { useFeedback } from "@/providers/FeedbackProvider";
import { F } from "@/fonts";

export default function PlayersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { toast, confirm, fail } = useFeedback();
  const { data, isLoading, error, refetch, isRefetching } = usePlayers();
  const stats = useCareerStats();
  const archive = useArchivePlayer();
  const remove = useDeletePlayer();
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<Player | "new" | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const wide = useIsWide();

  const statsById = useMemo(() => new Map((stats.data ?? []).map((s) => [s.player_id, s])), [stats.data]);

  const list = useMemo(() => {
    const q = query
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
    return (data ?? [])
      .filter((p) => showArchived || !p.archived_at)
      .filter((p) =>
        `${p.name} ${p.nickname ?? ""} ${p.team_name ?? ""}`
          .normalize("NFD")
          .replace(/[̀-ͯ]/g, "")
          .toLowerCase()
          .includes(q),
      );
  }, [data, query, showArchived]);

  const archivedCount = (data ?? []).filter((p) => p.archived_at).length;

  const onDelete = async (p: Player) => {
    setMenuFor(null);
    const played = (statsById.get(p.id)?.tournaments ?? 0) > 0;
    if (played) {
      const ok = await confirm({
        title: `Arquivar ${p.name}?`,
        message:
          "Este jogador já participou de torneios, então o histórico é mantido. Arquivado, ele some da lista e não aparece para novos torneios.",
        confirmLabel: "Arquivar",
      });
      if (!ok) return;
      archive.mutate(
        { id: p.id, archived: true },
        { onSuccess: () => toast("Jogador arquivado."), onError: (e) => fail(e) },
      );
      return;
    }
    const ok = await confirm({
      title: `Excluir ${p.name}?`,
      message: "Esta ação não pode ser desfeita.",
      confirmLabel: "Excluir",
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(p.id, { onSuccess: () => toast("Jogador excluído."), onError: (e) => fail(e) });
  };

  return (
    <Screen
      refreshing={isRefetching}
      onRefresh={refetch}
      overlay={
        data?.length && !wide ? (
          // FAB simples: o FAB.Group do Paper gera <button> dentro de <button> no web
          <FAB icon="account-plus" label="Adicionar" style={styles.fab} onPress={() => setEditing("new")} />
        ) : null
      }
    >
      <PageTitle title="Elenco" />
      <View style={styles.headerRow}>
        <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
          {/* no celular o título já está no cabeçalho */}
          {wide ? (
            <Text variant="headlineSmall" style={{ fontFamily: F.heavy }}>
              Elenco
            </Text>
          ) : null}
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Seus jogadores ficam salvos e podem entrar em quantos torneios você quiser.
          </Text>
        </View>
        {data?.length ? (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button mode="outlined" icon="playlist-plus" onPress={() => setBulkOpen(true)}>
              Colar lista
            </Button>
            {wide ? (
              <Button mode="contained" icon="account-plus" onPress={() => setEditing("new")}>
                Adicionar
              </Button>
            ) : null}
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <SkeletonCards count={6} height={64} />
      ) : error ? (
        <ErrorView error={error} onRetry={refetch} />
      ) : !data?.length ? (
        <EmptyState
          icon="account-group-outline"
          title="Seu elenco está vazio"
          description="Adicione os jogadores um a um ou cole uma lista de nomes de uma só vez."
          action={
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              <Button mode="contained" icon="account-plus" onPress={() => setEditing("new")}>
                Adicionar jogador
              </Button>
              <Button mode="outlined" icon="playlist-plus" onPress={() => setBulkOpen(true)}>
                Colar lista
              </Button>
            </View>
          }
        />
      ) : (
        <>
          <Searchbar placeholder="Buscar por nome, apelido ou time" value={query} onChangeText={setQuery} />
          {archivedCount > 0 ? (
            <View style={styles.switchRow}>
              <Text variant="bodyMedium">Mostrar arquivados ({archivedCount})</Text>
              <Switch value={showArchived} onValueChange={setShowArchived} />
            </View>
          ) : null}
          <Surface elevation={1} style={[styles.list, { backgroundColor: theme.colors.surface }]}>
            {list.map((p, index) => {
              const s = statsById.get(p.id);
              const summary = s?.played
                ? `${s.played} jogos · ${s.wins}V ${s.draws}E ${s.losses}D${s.titles ? ` · 🏆 ${s.titles}` : ""}`
                : "Ainda sem jogos";
              return (
                <FadeIn key={p.id} index={index}>
                <List.Item
                  title={p.nickname ? `${p.name} "${p.nickname}"` : p.name}
                  description={[p.team_name, summary].filter(Boolean).join(" · ")}
                  titleStyle={{ fontFamily: F.semibold, opacity: p.archived_at ? 0.5 : 1 }}
                  onPress={() => router.push(`/players/${p.id}`)}
                  left={() => (
                    <View style={{ justifyContent: "center", paddingLeft: 8, opacity: p.archived_at ? 0.5 : 1 }}>
                      <PlayerAvatar name={p.name} uri={p.avatar_url} />
                    </View>
                  )}
                  right={() => (
                    <Menu
                      visible={menuFor === p.id}
                      onDismiss={() => setMenuFor(null)}
                      anchor={
                        <IconButton icon="dots-vertical" onPress={() => setMenuFor(p.id)} accessibilityLabel="Ações" />
                      }
                    >
                      <Menu.Item
                        leadingIcon="pencil"
                        title="Editar"
                        onPress={() => {
                          setMenuFor(null);
                          setEditing(p);
                        }}
                      />
                      {p.archived_at ? (
                        <Menu.Item
                          leadingIcon="archive-arrow-up-outline"
                          title="Desarquivar"
                          onPress={() => {
                            setMenuFor(null);
                            archive.mutate({ id: p.id, archived: false });
                          }}
                        />
                      ) : (
                        <Menu.Item leadingIcon="delete-outline" title="Excluir / arquivar" onPress={() => onDelete(p)} />
                      )}
                    </Menu>
                  )}
                />
                </FadeIn>
              );
            })}
            {list.length === 0 ? (
              <Text style={{ padding: 16, textAlign: "center" }}>Nenhum jogador encontrado.</Text>
            ) : null}
          </Surface>
        </>
      )}

      <PlayerDialog player={editing} onDismiss={() => setEditing(null)} />
      <BulkDialog open={bulkOpen} existing={data ?? []} onDismiss={() => setBulkOpen(false)} />
    </Screen>
  );
}

function BulkDialog({ open, existing, onDismiss }: { open: boolean; existing: Player[]; onDismiss: () => void }) {
  const { toast, fail } = useFeedback();
  const create = useCreatePlayers();
  const [text, setText] = useState("");

  const existingNames = new Set(existing.map((p) => p.name.trim().toLowerCase()));
  const names = [
    ...new Set(
      text
        .split(/\r?\n|,|;/)
        .map((n) => n.trim())
        .filter((n) => n.length > 0 && n.length <= 60),
    ),
  ];
  const fresh = names.filter((n) => !existingNames.has(n.toLowerCase()));
  const duplicates = names.length - fresh.length;

  const submit = async () => {
    try {
      await create.mutateAsync(fresh.map((name) => ({ name })));
      toast(`${fresh.length} jogador${fresh.length > 1 ? "es adicionados" : " adicionado"}!`);
      setText("");
      onDismiss();
    } catch (e) {
      fail(e);
    }
  };

  return (
    <Portal>
      <Dialog visible={open} onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title>Colar lista de nomes</Dialog.Title>
        <Dialog.Content style={{ gap: 8 }}>
          <Text variant="bodyMedium">Um nome por linha (ou separados por vírgula).</Text>
          <TextInput
            mode="outlined"
            multiline
            numberOfLines={8}
            value={text}
            onChangeText={setText}
            placeholder={"Ana\nBruno\nCarlos"}
            style={{ minHeight: 160 }}
          />
          <HelperText type="info" visible>
            {fresh.length} novo{fresh.length === 1 ? "" : "s"}
            {duplicates ? ` · ${duplicates} já no elenco (ignorado${duplicates > 1 ? "s" : ""})` : ""}
          </HelperText>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Cancelar</Button>
          <Button mode="contained" onPress={submit} disabled={!fresh.length || create.isPending} loading={create.isPending}>
            Adicionar {fresh.length || ""}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  fab: { position: "absolute", right: 16, bottom: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  list: { borderRadius: 16, overflow: "hidden", paddingVertical: 4 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dialog: { maxWidth: 480, width: "92%", alignSelf: "center" },
});
