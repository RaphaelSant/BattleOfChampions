import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Share, StyleSheet, View } from "react-native";
import { Button, Divider, IconButton, List, Menu, Surface, Switch, Text, TextInput, useTheme } from "react-native-paper";
import {
  useCreateInvite,
  useInvites,
  useMembers,
  useRemoveMember,
  useRevokeInvite,
  useUpdateMemberRole,
} from "@/api/members";
import {
  useDeleteTournament,
  useReopenTournament,
  useResetTournament,
  useUpdateTournament,
} from "@/api/tournaments";
import { FORMAT_LABELS, type MemberRole, ROLE_LABELS } from "@/lib/domain";
import { inviteLink, publicLink, randomSlug } from "@/lib/links";
import { useAuth } from "@/providers/AuthProvider";
import { useFeedback } from "@/providers/FeedbackProvider";
import { PlayerAvatar } from "../PlayerAvatar";
import type { TournamentData } from "./context";
import { F } from "@/fonts";

async function shareOrCopy(url: string, title: string, toast: (m: string, kind?: "success" | "error" | "info") => void) {
  if (Platform.OS !== "web") {
    try {
      await Share.share({ message: `${title}\n${url}`, url });
      return;
    } catch {
      // cai para copiar
    }
  }
  await Clipboard.setStringAsync(url);
  toast("Link copiado!", "info");
}

export function ManageTab({ data }: { data: TournamentData }) {
  const theme = useTheme();
  const router = useRouter();
  const { userId } = useAuth();
  const { toast, confirm, fail } = useFeedback();
  const id = data.tournament.id;
  const t = data.tournament;

  const update = useUpdateTournament(id);
  const reset = useResetTournament(id);
  const reopen = useReopenTournament(id);
  const del = useDeleteTournament();
  const members = useMembers(id);
  const invites = useInvites(id, data.isOwner);
  const createInvite = useCreateInvite(id);
  const revokeInvite = useRevokeInvite(id);
  const updateRole = useUpdateMemberRole(id);
  const removeMember = useRemoveMember(id);

  const [name, setName] = useState(t.name);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [syncedName, setSyncedName] = useState(t.name);
  if (t.name !== syncedName) {
    setSyncedName(t.name);
    setName(t.name);
  }

  const card = [styles.card, { backgroundColor: theme.colors.surface }];
  const run = (p: Promise<unknown>, ok: string) => p.then(() => toast(ok)).catch((e) => fail(e));

  const togglePublic = (value: boolean) =>
    run(
      update.mutateAsync({ is_public: value, public_slug: t.public_slug ?? randomSlug(t.name) }),
      value ? "Link público ativado." : "Link público desativado.",
    );

  const newInvite = (role: "editor" | "viewer") =>
    createInvite.mutate(role, {
      onSuccess: (inv) => shareOrCopy(inviteLink(inv.token), `Convite para "${t.name}"`, toast),
      onError: (e) => fail(e),
    });

  return (
    <View style={{ gap: 16 }}>
      {data.isOwner ? (
        <Surface elevation={1} style={card}>
          <Text variant="titleMedium" style={styles.title}>
            Informações
          </Text>
          <TextInput mode="outlined" label="Nome do torneio" value={name} onChangeText={setName} maxLength={80} />
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            Formato: {FORMAT_LABELS[data.format]}
          </Text>
          <Button
            mode="contained-tonal"
            style={{ alignSelf: "flex-end" }}
            disabled={!name.trim() || name.trim() === t.name}
            loading={update.isPending}
            onPress={() => run(update.mutateAsync({ name: name.trim() }), "Nome atualizado.")}
          >
            Salvar
          </Button>
        </Surface>
      ) : null}

      <Surface elevation={1} style={card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text variant="titleMedium" style={styles.title}>
              Página pública
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Qualquer pessoa com o link vê tabela, jogos e chaveamento, sem precisar de conta.
            </Text>
          </View>
          {data.isOwner ? <Switch value={t.is_public} onValueChange={togglePublic} /> : null}
        </View>
        {t.is_public && t.public_slug ? (
          <View style={styles.rowBetween}>
            <Text variant="bodyMedium" numberOfLines={1} style={{ flex: 1, color: theme.colors.primary }}>
              {publicLink(t.public_slug)}
            </Text>
            <IconButton
              icon="share-variant"
              accessibilityLabel="Compartilhar link público"
              onPress={() => shareOrCopy(publicLink(t.public_slug!), t.name, toast)}
            />
          </View>
        ) : null}
      </Surface>

      <Surface elevation={1} style={[card, { paddingHorizontal: 0 }]}>
        <Text variant="titleMedium" style={[styles.title, { paddingHorizontal: 16 }]}>
          Organizadores
        </Text>
        {(members.data ?? []).map((m) => {
          const isMe = m.user_id === userId;
          const canManage = data.isOwner && m.role !== "owner";
          return (
            <List.Item
              key={m.user_id}
              title={`${m.profile?.display_name ?? "Usuário"}${isMe ? " (você)" : ""}`}
              description={ROLE_LABELS[m.role as MemberRole]}
              left={() => (
                <View style={{ justifyContent: "center", paddingLeft: 16 }}>
                  <PlayerAvatar name={m.profile?.display_name ?? "?"} uri={m.profile?.avatar_url} size={36} />
                </View>
              )}
              right={() =>
                canManage ? (
                  <Menu
                    visible={menuFor === m.user_id}
                    onDismiss={() => setMenuFor(null)}
                    anchor={<IconButton icon="dots-vertical" onPress={() => setMenuFor(m.user_id)} />}
                  >
                    <Menu.Item
                      leadingIcon="pencil"
                      title={m.role === "editor" ? "Tornar visualizador" : "Tornar editor"}
                      onPress={() => {
                        setMenuFor(null);
                        updateRole.mutate(
                          { userId: m.user_id, role: m.role === "editor" ? "viewer" : "editor" },
                          { onError: (e) => fail(e) },
                        );
                      }}
                    />
                    <Menu.Item
                      leadingIcon="account-remove"
                      title="Remover"
                      onPress={async () => {
                        setMenuFor(null);
                        if (await confirm({ title: "Remover este organizador?", confirmLabel: "Remover", destructive: true }))
                          removeMember.mutate(m.user_id, { onError: (e) => fail(e) });
                      }}
                    />
                  </Menu>
                ) : isMe && m.role !== "owner" ? (
                  <Button
                    compact
                    textColor={theme.colors.error}
                    onPress={async () => {
                      if (await confirm({ title: "Sair deste torneio?", confirmLabel: "Sair", destructive: true })) {
                        try {
                          await removeMember.mutateAsync(m.user_id);
                          toast("Você saiu do torneio.", "info");
                          router.dismissTo("/");
                        } catch (e) {
                          fail(e);
                        }
                      }
                    }}
                  >
                    Sair
                  </Button>
                ) : null
              }
            />
          );
        })}
        {data.isOwner ? (
          <>
            <Divider style={{ marginVertical: 8 }} />
            <View style={{ paddingHorizontal: 16, gap: 8 }}>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                Convide alguém por link (vale 7 dias e pode ser usado uma vez). Editores lançam placares; visualizadores só
                acompanham.
              </Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                <Button mode="contained-tonal" icon="account-edit" onPress={() => newInvite("editor")} loading={createInvite.isPending}>
                  Convidar editor
                </Button>
                <Button mode="outlined" icon="eye" onPress={() => newInvite("viewer")}>
                  Convidar visualizador
                </Button>
              </View>
            </View>
            {(invites.data ?? []).map((inv) => (
              <List.Item
                key={inv.id}
                title={`Convite de ${ROLE_LABELS[inv.role as MemberRole].toLowerCase()}`}
                description={`Expira em ${new Date(inv.expires_at).toLocaleDateString("pt-BR")}`}
                left={(p) => <List.Icon {...p} icon="link-variant" />}
                right={() => (
                  <View style={{ flexDirection: "row" }}>
                    <IconButton icon="content-copy" accessibilityLabel="Copiar link" onPress={() => shareOrCopy(inviteLink(inv.token), t.name, toast)} />
                    <IconButton
                      icon="close"
                      accessibilityLabel="Revogar convite"
                      onPress={() => revokeInvite.mutate(inv.id, { onError: (e) => fail(e) })}
                    />
                  </View>
                )}
              />
            ))}
          </>
        ) : null}
      </Surface>

      {data.isOwner ? (
        <Surface elevation={1} style={[card, { borderColor: theme.colors.errorContainer, borderWidth: 1 }]}>
          <Text variant="titleMedium" style={[styles.title, { color: theme.colors.error }]}>
            Zona de perigo
          </Text>
          {t.status === "finished" ? (
            <Button
              mode="outlined"
              icon="lock-open-variant"
              onPress={() => run(reopen.mutateAsync(), "Torneio reaberto.")}
            >
              Reabrir torneio
            </Button>
          ) : null}
          {t.status !== "draft" ? (
            <Button
              mode="outlined"
              icon="restart"
              textColor={theme.colors.error}
              onPress={async () => {
                const ok = await confirm({
                  title: "Reiniciar o torneio?",
                  message: "Todos os jogos e resultados serão apagados e o torneio volta para rascunho, para um novo sorteio. Os jogadores continuam no elenco.",
                  confirmLabel: "Reiniciar",
                  destructive: true,
                });
                if (ok) run(reset.mutateAsync(), "Torneio reiniciado.");
              }}
            >
              Reiniciar (novo sorteio)
            </Button>
          ) : null}
          <Button
            mode="contained"
            icon="delete"
            buttonColor={theme.colors.error}
            onPress={async () => {
              const ok = await confirm({
                title: `Excluir "${t.name}"?`,
                message: "O torneio, os jogos e os convites serão apagados para sempre. Esta ação não pode ser desfeita.",
                confirmLabel: "Excluir",
                destructive: true,
              });
              if (!ok) return;
              try {
                await del.mutateAsync(id);
                toast("Torneio excluído.");
                router.dismissTo("/");
              } catch (e) {
                fail(e);
              }
            }}
          >
            Excluir torneio
          </Button>
        </Surface>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, gap: 12 },
  title: { fontFamily: F.heavy },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: 12 },
});
