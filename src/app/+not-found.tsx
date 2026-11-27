import { Link, Stack } from "expo-router";
import { Button } from "react-native-paper";
import { Screen } from "@/components/Screen";
import { EmptyState } from "@/components/States";

export default function NotFound() {
  return (
    <Screen>
      <Stack.Screen options={{ title: "Página não encontrada" }} />
      <EmptyState
        icon="map-marker-question-outline"
        title="Página não encontrada"
        description="O endereço pode estar errado ou a página foi removida."
        action={
          <Link href="/" asChild>
            <Button mode="contained">Ir para o início</Button>
          </Link>
        }
      />
    </Screen>
  );
}
