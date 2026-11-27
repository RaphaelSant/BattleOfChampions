import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { createContext, type PropsWithChildren, useCallback, useContext, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Dialog, Portal, Snackbar, Text, useTheme } from "react-native-paper";
import { F } from "@/fonts";
import { errorMessage } from "@/lib/errors";
import { haptic } from "@/lib/haptics";
import { feedbackColors } from "@/theme";

type ToastKind = "success" | "error" | "info";

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
}

interface Feedback {
  /** Aviso rápido; padrão = sucesso. */
  toast: (message: string, kind?: ToastKind) => void;
  /** Aviso de erro com a mensagem traduzida do Supabase/Postgres. */
  fail: (error: unknown) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<Feedback>({
  toast: () => {},
  fail: () => {},
  confirm: async () => false,
});

const ICONS: Record<ToastKind, React.ComponentProps<typeof MaterialCommunityIcons>["name"]> = {
  success: "check-circle",
  error: "alert-circle",
  info: "information",
};

/** Avisos (Snackbar colorido) e confirmações (Dialog), com vibração no celular. */
export function FeedbackProvider({ children }: PropsWithChildren) {
  const theme = useTheme();
  const [toastState, setToastState] = useState<{ message: string; kind: ToastKind; id: number } | null>(null);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const toast = useCallback((message: string, kind: ToastKind = "success") => {
    if (kind === "success") haptic.success();
    else if (kind === "error") haptic.error();
    setToastState({ message, kind, id: Date.now() });
  }, []);

  const fail = useCallback((error: unknown) => toast(errorMessage(error), "error"), [toast]);

  const confirm = useCallback((opts: ConfirmOptions) => {
    if (opts.destructive) haptic.warning();
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setDialog(opts);
    });
  }, []);

  const close = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setDialog(null);
  };

  const value = useMemo(() => ({ toast, fail, confirm }), [toast, fail, confirm]);
  const mode = theme.dark ? "dark" : "light";
  const kind = toastState?.kind ?? "info";
  const accent = feedbackColors[kind][mode];

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <Portal>
        <Dialog
          visible={!!dialog}
          onDismiss={() => close(false)}
          style={{ maxWidth: 460, alignSelf: "center", width: "90%", borderRadius: 24 }}
        >
          <Dialog.Icon
            icon={dialog?.icon ?? (dialog?.destructive ? "alert-outline" : "help-circle-outline")}
            color={dialog?.destructive ? theme.colors.error : theme.colors.primary}
          />
          <Dialog.Title style={styles.center}>{dialog?.title}</Dialog.Title>
          {dialog?.message ? (
            <Dialog.Content>
              <Text variant="bodyMedium" style={[styles.center, { color: theme.colors.onSurfaceVariant }]}>
                {dialog.message}
              </Text>
            </Dialog.Content>
          ) : null}
          <Dialog.Actions>
            <Button onPress={() => close(false)}>{dialog?.cancelLabel ?? "Cancelar"}</Button>
            <Button
              mode="contained"
              buttonColor={dialog?.destructive ? theme.colors.error : undefined}
              textColor={dialog?.destructive ? theme.colors.onError : undefined}
              onPress={() => close(true)}
            >
              {dialog?.confirmLabel ?? "Confirmar"}
            </Button>
          </Dialog.Actions>
        </Dialog>
        <Snackbar
          key={toastState?.id}
          visible={!!toastState}
          onDismiss={() => setToastState(null)}
          duration={kind === "error" ? 6000 : 3200}
          action={{ label: "OK", onPress: () => setToastState(null) }}
          style={[styles.snack, { borderLeftColor: accent }]}
          wrapperStyle={styles.snackWrapper}
        >
          <View style={styles.snackRow} accessibilityLiveRegion="polite">
            <MaterialCommunityIcons name={ICONS[kind]} size={20} color={accent} />
            <Text style={[styles.snackText, { color: theme.colors.inverseOnSurface }]}>{toastState?.message}</Text>
          </View>
        </Snackbar>
      </Portal>
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => useContext(FeedbackContext);

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  snackWrapper: { alignItems: "center" },
  snack: { borderLeftWidth: 4, borderRadius: 14, maxWidth: 560, alignSelf: "center" },
  snackRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  snackText: { flexShrink: 1, fontFamily: F.medium },
});
