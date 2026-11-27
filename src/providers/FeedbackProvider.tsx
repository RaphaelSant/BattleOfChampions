import { createContext, type PropsWithChildren, useCallback, useContext, useRef, useState } from "react";
import { Button, Dialog, Portal, Snackbar, Text } from "react-native-paper";

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface Feedback {
  toast: (message: string) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<Feedback>({
  toast: () => {},
  confirm: async () => false,
});

/** Avisos (Snackbar) e confirmações (Dialog) no lugar do antigo SweetAlert. */
export function FeedbackProvider({ children }: PropsWithChildren) {
  const [message, setMessage] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const toast = useCallback((m: string) => setMessage(m), []);

  const confirm = useCallback(
    (opts: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setDialog(opts);
      }),
    [],
  );

  const close = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setDialog(null);
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}
      <Portal>
        <Dialog visible={!!dialog} onDismiss={() => close(false)} style={{ maxWidth: 480, alignSelf: "center", width: "90%" }}>
          <Dialog.Title>{dialog?.title}</Dialog.Title>
          {dialog?.message ? (
            <Dialog.Content>
              <Text variant="bodyMedium">{dialog.message}</Text>
            </Dialog.Content>
          ) : null}
          <Dialog.Actions>
            <Button onPress={() => close(false)}>{dialog?.cancelLabel ?? "Cancelar"}</Button>
            <Button
              mode="contained"
              buttonColor={dialog?.destructive ? "#B3261E" : undefined}
              onPress={() => close(true)}
            >
              {dialog?.confirmLabel ?? "Confirmar"}
            </Button>
          </Dialog.Actions>
        </Dialog>
        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3500}>
          {message}
        </Snackbar>
      </Portal>
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => useContext(FeedbackContext);
