import * as ImagePicker from "expo-image-picker";
import { supabase } from "./supabase";

const BUCKET = "avatars";

/** Abre a galeria para escolher uma foto quadrada. Retorna null se a pessoa cancelar. */
export async function pickSquareImage() {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (res.canceled || !res.assets?.length) return null;
  return res.assets[0];
}

/** Envia a imagem para `avatars/<uid>/<prefixo>-<data>.<ext>` e devolve a URL pública. */
export async function uploadAvatar(asset: ImagePicker.ImagePickerAsset, userId: string, prefix: string) {
  const contentType = asset.mimeType ?? "image/jpeg";
  if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
    throw new Error("Use uma imagem JPG, PNG ou WEBP.");
  }
  if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 2 MB.");
  const ext = contentType.split("/")[1].replace("jpeg", "jpg");
  const path = `${userId}/${prefix}-${Date.now()}.${ext}`;
  const body = asset.file ?? (await (await fetch(asset.uri)).arrayBuffer());
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType, upsert: false });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Apaga do Storage uma foto antiga (ignora URLs que não são do bucket). */
export async function removeAvatar(url: string | null | undefined) {
  const marker = `/object/public/${BUCKET}/`;
  const i = url?.indexOf(marker) ?? -1;
  if (!url || i < 0) return;
  await supabase.storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + marker.length))]);
}
