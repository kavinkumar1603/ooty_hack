export type MediaKind = "audio" | "image" | "video";

export interface LimitsConfig {
  audio: {
    extensions: readonly string[];
    maxBytes: number;
    minDurationSec: number;
    maxDurationSec: number;
  };
  image: {
    extensions: readonly string[];
    maxBytes: number;
    minWidth: number;
    minHeight: number;
    maxSide: number;
  };
  video: {
    extensions: readonly string[];
    maxBytes: number;
    minDurationSec: number;
    maxDurationSec: number;
  };
  batch: {
    maxFiles: number;
    maxTotalBytes: number;
  };
}

export const APP_CONFIG: {
  limits: LimitsConfig;
  defaultApiBaseUrl: string;
  defaultUseMock: boolean;
  sites: readonly string[];
  habitats: readonly string[];
} = {
  limits: {
    audio: {
      extensions: [".wav", ".mp3", ".flac", ".ogg", ".m4a", ".aac", ".webm"],
      maxBytes: 50 * 1024 * 1024,
      minDurationSec: 1,
      maxDurationSec: 10 * 60,
    },
    image: {
      extensions: [".jpg", ".jpeg", ".png", ".webp", ".heic"],
      maxBytes: 15 * 1024 * 1024,
      minWidth: 224,
      minHeight: 224,
      maxSide: 12000,
    },
    video: {
      extensions: [".mp4", ".mov", ".webm", ".mkv"],
      maxBytes: 300 * 1024 * 1024,
      minDurationSec: 1,
      maxDurationSec: 5 * 60,
    },
    batch: {
      maxFiles: 20,
      maxTotalBytes: 600 * 1024 * 1024,
    },
  },
  defaultApiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000",
  defaultUseMock: (import.meta.env.VITE_USE_MOCK ?? "true") !== "false",
  sites: [
    "Nilgiri North — Shola Ridge",
    "Avalanche Valley — Stream 04",
    "Mukurthi — High Grassland",
    "Mudumalai — Riparian Edge",
    "Kundah — Tea-Forest Buffer",
    "Sispara — Cloud Pass",
  ],
  habitats: [
    "shola forest",
    "grassland",
    "plantation",
    "riparian",
    "scrub",
    "other",
  ],
};
