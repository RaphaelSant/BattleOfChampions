import Head from "expo-router/head";

/** Título da aba do navegador (web) — ajuda a se achar no histórico e entre abas. */
export function PageTitle({ title }: { title?: string | null }) {
  return (
    <Head>
      <title>{title ? `${title} · Battle of Champions` : "Battle of Champions"}</title>
    </Head>
  );
}
