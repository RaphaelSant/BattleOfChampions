import * as Linking from "expo-linking";
import { Platform } from "react-native";

/** URL pública do site (para links compartilháveis). */
export function siteUrl(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") return window.location.origin;
  return process.env.EXPO_PUBLIC_SITE_URL ?? "https://battleofchampions.app";
}

/** Link que abre o app (deep link no mobile, URL no web). */
export const appLink = (path: string) =>
  Platform.OS === "web" ? `${siteUrl()}${path}` : Linking.createURL(path);

export const publicLink = (slug: string) => `${siteUrl()}/p/${slug}`;
export const inviteLink = (token: string) => `${siteUrl()}/invite/${token}`;

export function randomSlug(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || "torneio"}-${suffix}`;
}
