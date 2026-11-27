import { Avatar } from "react-native-paper";
import { F } from "@/fonts";

const PALETTE = ["#1B7A43", "#2B6CB0", "#B7791F", "#9B2C2C", "#6B46C1", "#2C7A7B", "#C05621", "#4A5568"];

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

function colorFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function PlayerAvatar({ name, size = 36, uri }: { name: string; size?: number; uri?: string | null }) {
  if (uri) return <Avatar.Image size={size} source={{ uri }} style={{ backgroundColor: colorFor(name) }} />;
  return (
    <Avatar.Text
      size={size}
      label={initials(name)}
      style={{ backgroundColor: colorFor(name) }}
      color="#FFFFFF"
      labelStyle={{ fontSize: size * 0.4, fontFamily: F.displayBold }}
    />
  );
}

export const displayName = (p: { name: string; nickname?: string | null }) =>
  p.nickname ? `${p.name} "${p.nickname}"` : p.name;
