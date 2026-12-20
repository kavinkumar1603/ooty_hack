import { fileTypeFromBuffer } from "file-type";
import type { MediaKind } from "@/config";

export interface SniffResult {
  mime: string;
  ext: string;
  kind: MediaKind | null;
}

export function kindFromMime(mime: string): MediaKind | null {
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return null;
}

export function kindFromExtension(filename: string): MediaKind | null {
  const lower = filename.toLowerCase();
  if (
    lower.endsWith(".wav") ||
    lower.endsWith(".mp3") ||
    lower.endsWith(".flac") ||
    lower.endsWith(".ogg") ||
    lower.endsWith(".m4a") ||
    lower.endsWith(".aac")
  ) {
    return "audio";
  }
  if (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".heic")
  ) {
    return "image";
  }
  if (
    lower.endsWith(".mp4") ||
    lower.endsWith(".mov") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".mkv")
  ) {
    return "video";
  }
  return null;
}

export async function sniffFile(file: File): Promise<SniffResult> {
  const headerSlice = file.slice(0, 8192);
  const buf = await headerSlice.arrayBuffer();
  const detected = await fileTypeFromBuffer(new Uint8Array(buf));

  if (detected) {
    let kind = kindFromMime(detected.mime);
    // webm can be audio-only if declared as audio/webm
    if (detected.mime === "video/webm" && file.type.startsWith("audio/")) {
      kind = "audio";
    }
    return {
      mime: detected.mime,
      ext: `.${detected.ext}`,
      kind,
    };
  }

  // Fallback to declared MIME or extension
  const fallbackKind =
    kindFromMime(file.type) ?? kindFromExtension(file.name);
  return {
    mime: file.type || "application/octet-stream",
    ext: file.name.includes(".")
      ? `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`
      : "",
    kind: fallbackKind,
  };
}
