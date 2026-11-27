import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text, useTheme } from "react-native-paper";
import { errorMessage } from "@/lib/errors";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <View style={[styles.iconWrap, { backgroundColor: theme.colors.primaryContainer }]}>
        <MaterialCommunityIcons name={icon} size={40} color={theme.colors.onPrimaryContainer} />
      </View>
      <Text variant="titleMedium" style={styles.text}>
        {title}
      </Text>
      {description ? (
        <Text variant="bodyMedium" style={[styles.text, { color: theme.colors.onSurfaceVariant }]}>
          {description}
        </Text>
      ) : null}
      {action}
    </View>
  );
}

export function LoadingView({ label }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" />
      {label ? <Text variant="bodyMedium">{label}</Text> : null}
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="alert-circle-outline"
      title="Algo deu errado"
      description={errorMessage(error)}
      action={
        onRetry ? (
          <Button mode="contained-tonal" icon="refresh" onPress={onRetry}>
            Tentar de novo
          </Button>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 12, minHeight: 280 },
  iconWrap: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  text: { textAlign: "center", maxWidth: 420 },
});
