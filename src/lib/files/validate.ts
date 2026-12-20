import { APP_CONFIG, type MediaKind } from "@/config";
import type { ValidationIssue } from "@/store/studioStore";
import { sniffFile, kindFromExtension } from "./sniff";
import { hashFile } from "./hash";
import { extractExif } from "./exif";
import { formatBytes } from "@/lib/format";

export interface ValidatedFileMeta {
  kind: MediaKind;
  sniffedMime: string;
  hash: string;
  durationSec?: number;
  width?: number;
  height?: number;
  hasAudioTrack?: boolean;
  timestamp: number;
  timestampSource: "exif" | "file";
  exifLat?: number;
  exifLng?: number;
  cameraModel?: string;
  issues: ValidationIssue[];
  status: "ready" | "error";
}

function issue(
  severity: ValidationIssue["severity"],
  message: string,
  howToFix?: string
): ValidationIssue {
  return {
    id: `iss-${Math.random().toString(36).slice(2, 9)}`,
    severity,
    message,
    howToFix,
  };
}

async function probeAudio(file: File): Promise<{
  durationSec: number;
  silent: boolean;
}> {
  const ctx = new AudioContext();
  try {
    const buf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(buf);
    const ch = decoded.getChannelData(0);
    let sumSq = 0;
    const step = Math.max(1, Math.floor(ch.length / 10000));
    let count = 0;
    for (let i = 0; i < ch.length; i += step) {
      const v = ch[i] ?? 0;
      sumSq += v * v;
      count++;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, count));
    return {
      durationSec: decoded.duration,
      silent: rms < 0.002,
    };
  } finally {
    await ctx.close();
  }
}

async function probeImage(file: File): Promise<{
  width: number;
  height: number;
}> {
  const bitmap = await createImageBitmap(file);
  const res = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return res;
}

async function probeVideo(file: File): Promise<{
  durationSec: number;
  width: number;
  height: number;
  hasAudioTrack: boolean;
}> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.muted = true;
      video.onloadedmetadata = () => {
        const v = video as HTMLVideoElement & {
          mozHasAudio?: boolean;
          webkitAudioDecodedByteCount?: number;
          audioTracks?: { length: number };
        };
        const hasAudio =
          v.mozHasAudio ??
          (v.audioTracks ? v.audioTracks.length > 0 : true);
        resolve({
          durationSec: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
          hasAudioTrack: Boolean(hasAudio),
        });
      };
      video.onerror = () => {
        reject(new Error("Unsupported video codec or container"));
      };
      video.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function validateFile(
  file: File,
  existingHashes: Set<string>,
  checkServerDuplicate?: (hash: string) => Promise<boolean>
): Promise<ValidatedFileMeta> {
  const issues: ValidationIssue[] = [];
  const limits = APP_CONFIG.limits;

  // 1. Empty file
  if (file.size === 0) {
    issues.push(
      issue(
        "error",
        "This file is empty (0 bytes).",
        "Check that the recording finished saving before copying it."
      )
    );
  }

  // 2. Magic-byte sniff
  const sniff = await sniffFile(file);
  const extKind = kindFromExtension(file.name);
  const kind: MediaKind = sniff.kind ?? extKind ?? "image";

  if (!sniff.kind && !extKind) {
    issues.push(
      issue(
        "error",
        `Unsupported file format (${file.name}).`,
        "Use WAV/MP3/FLAC/OGG for audio, JPG/PNG/WebP for images, or MP4/MOV/WebM for video."
      )
    );
  } else if (extKind && sniff.kind && extKind !== sniff.kind) {
    issues.push(
      issue(
        "warning",
        `File extension (${extKind}) does not match detected content (${sniff.mime}).`,
        "CanopyScope will process it using its detected content type."
      )
    );
  }

  // 3. Size limits
  const maxBytes = limits[kind].maxBytes;
  if (file.size > maxBytes) {
    issues.push(
      issue(
        "error",
        `File is ${formatBytes(file.size)}, which exceeds the ${formatBytes(maxBytes)} limit for ${kind}.`,
        "Trim or compress the file before uploading."
      )
    );
  }

  // 4 & 5. Decode + duration/dimension checks
  let durationSec: number | undefined;
  let width: number | undefined;
  let height: number | undefined;
  let hasAudioTrack: boolean | undefined;

  if (file.size > 0) {
    if (kind === "audio") {
      try {
        const res = await probeAudio(file);
        durationSec = res.durationSec;
        if (durationSec < limits.audio.minDurationSec) {
          issues.push(
            issue(
              "error",
              `Audio is too short (${durationSec.toFixed(1)}s). Minimum is ${limits.audio.minDurationSec}s.`
            )
          );
        } else if (durationSec > limits.audio.maxDurationSec) {
          issues.push(
            issue(
              "error",
              `Audio is ${Math.round(durationSec)}s long. Maximum is ${limits.audio.maxDurationSec}s.`
            )
          );
        }
        if (res.silent) {
          issues.push(
            issue(
              "warning",
              "This recording looks silent.",
              "Check microphone gain or upload anyway if the call is very faint."
            )
          );
        }
      } catch {
        issues.push(
          issue(
            "error",
            "Could not decode audio (corrupted or unsupported codec).",
            "Convert to WAV or MP3 and try again."
          )
        );
      }
    } else if (kind === "image") {
      try {
        const res = await probeImage(file);
        width = res.width;
        height = res.height;
        if (
          width < limits.image.minWidth ||
          height < limits.image.minHeight
        ) {
          issues.push(
            issue(
              "error",
              `Image is ${width}×${height} px. Minimum is ${limits.image.minWidth}×${limits.image.minHeight} px.`
            )
          );
        }
        if (width > limits.image.maxSide || height > limits.image.maxSide) {
          issues.push(
            issue(
              "error",
              `Image exceeds ${limits.image.maxSide} px on one side.`
            )
          );
        }
      } catch {
        issues.push(
          issue(
            "error",
            "Could not decode image.",
            "Ensure the file is a valid JPG, PNG, or WebP."
          )
        );
      }
    } else if (kind === "video") {
      try {
        const res = await probeVideo(file);
        durationSec = res.durationSec;
        width = res.width;
        height = res.height;
        hasAudioTrack = res.hasAudioTrack;
        if (durationSec < limits.video.minDurationSec) {
          issues.push(
            issue(
              "error",
              `Video is too short (${durationSec.toFixed(1)}s). Minimum is ${limits.video.minDurationSec}s.`
            )
          );
        } else if (durationSec > limits.video.maxDurationSec) {
          issues.push(
            issue(
              "error",
              `Video is ${Math.round(durationSec)}s long. Maximum is ${limits.video.maxDurationSec}s.`
            )
          );
        }
        if (!hasAudioTrack) {
          issues.push(
            issue(
              "info",
              "No audio track: sight-only analysis.",
              "Video frames will still be analysed."
            )
          );
        }
      } catch {
        issues.push(
          issue(
            "warning",
            "Browser cannot preview this video codec.",
            "You can still upload the original, or convert a preview in the inspector."
          )
        );
      }
    }
  }

  // 6. SHA-256 hash & duplicate detection
  const hash = await hashFile(file);
  if (existingHashes.has(hash)) {
    issues.push(
      issue(
        "warning",
        "Duplicate file: already staged in this session.",
        "Remove the duplicate or acknowledge to upload again."
      )
    );
  } else if (checkServerDuplicate) {
    try {
      const exists = await checkServerDuplicate(hash);
      if (exists) {
        issues.push(
          issue(
            "warning",
            "This file already exists in CanopyScope history.",
            "Acknowledge to re-analyse it anyway."
          )
        );
      }
    } catch {
      // ignore network error on duplicate check
    }
  }

  // EXIF extraction
  const exif = kind === "image" ? await extractExif(file) : {};
  const timestamp = exif.timestamp ?? file.lastModified;
  const timestampSource = exif.timestamp ? "exif" : "file";

  const hasErrors = issues.some((i) => i.severity === "error");

  return {
    kind,
    sniffedMime: sniff.mime,
    hash,
    durationSec,
    width,
    height,
    hasAudioTrack,
    timestamp,
    timestampSource,
    exifLat: exif.lat,
    exifLng: exif.lng,
    cameraModel: exif.cameraModel,
    issues,
    status: hasErrors ? "error" : "ready",
  };
}
