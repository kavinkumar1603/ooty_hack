import { z } from "zod";

export type Decision =
  | "KNOWN_SPECIES"
  | "NOVEL_CANDIDATE"
  | "NOISE"
  | "AMBIGUOUS";

export type Stage =
  | "queued"
  | "extracting_audio"
  | "sampling_frames"
  | "preprocessing"
  | "noise_gate"
  | "embedding"
  | "open_set"
  | "fusion"
  | "ecology"
  | "explanation"
  | "done"
  | "failed"
  | "cancelled";

export interface UploadMetadata {
  siteId?: string;
  recorderId?: string;
  timestamp?: string;
  lat?: number;
  lng?: number;
  habitat?: string;
  altitudeM?: number;
  tempC?: number;
  humidity?: number;
  notes?: string;
  timestampSource?: "exif" | "file" | "manual";
  locationStripped?: boolean;
}

export interface Capabilities {
  supports: {
    video: boolean;
    batch: boolean;
    resumable: boolean;
  };
  limits?: {
    maxFileBytes?: number;
    maxBatchFiles?: number;
  };
}

export interface FileExistsResponse {
  exists: boolean;
  observationId?: string;
}

export interface JobStatus {
  jobId: string;
  stage: Stage;
  progress: number;
  message?: string;
  observationId?: string;
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

export interface VideoBox {
  t: number;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  confidence: number;
}

export interface VideoSegmentResult {
  start: number;
  end: number;
  decision: Decision;
  confidence: number;
  boxes?: VideoBox[];
}

export interface Observation {
  id: string;
  decision: Decision;
  confidence: number;
  topPrediction?: {
    species: string;
    scientificName: string;
    confidence: number;
  };
  nearestKnown?: {
    species: string;
    distance: number;
  };
  explanation: string;
  modalities: ("audio" | "image" | "video" | "metadata")[];
  missingModalities: string[];
  audio?: {
    durationSec: number;
    windows: { start: number; end: number; bioProb: number }[];
    detections: {
      species: string;
      novel: boolean;
      start: number;
      end: number;
      fLow: number;
      fHigh: number;
      confidence: number;
    }[];
  };
  image?: {
    qualityScore: number;
    blurred: boolean;
    boxes: {
      x: number;
      y: number;
      w: number;
      h: number;
      label: string;
      confidence: number;
    }[];
  };
  video?: {
    durationSec: number;
    segments: VideoSegmentResult[];
  };
  novelty?: {
    score: number;
    sigmaDistance: number;
    threshold: number;
  };
  fusion?: {
    audioWeight: number;
    imageWeight: number;
    ecologyWeight: number;
    conflict: boolean;
    resolution?: string;
  };
  ecology?: {
    plausibility: number;
    status: "plausible" | "implausible" | "surprising-valid";
  };
  clusterId?: string;
  priorityScore?: number;
  createdAt: string;
  metadata?: UploadMetadata;
}

// Runtime zod schemas for API validation
export const CapabilitiesSchema = z.object({
  supports: z.object({
    video: z.boolean(),
    batch: z.boolean(),
    resumable: z.boolean(),
  }),
  limits: z
    .object({
      maxFileBytes: z.number().optional(),
      maxBatchFiles: z.number().optional(),
    })
    .optional(),
});

export const JobStatusSchema = z.object({
  jobId: z.string(),
  stage: z.enum([
    "queued",
    "extracting_audio",
    "sampling_frames",
    "preprocessing",
    "noise_gate",
    "embedding",
    "open_set",
    "fusion",
    "ecology",
    "explanation",
    "done",
    "failed",
    "cancelled",
  ]),
  progress: z.number().min(0).max(1),
  message: z.string().optional(),
  observationId: z.string().optional(),
  error: z
    .object({
      code: z.string(),
      message: z.string(),
      retryable: z.boolean(),
    })
    .optional(),
});

export const ObservationSchema = z.object({
  id: z.string(),
  decision: z.enum([
    "KNOWN_SPECIES",
    "NOVEL_CANDIDATE",
    "NOISE",
    "AMBIGUOUS",
  ]),
  confidence: z.number(),
  topPrediction: z
    .object({
      species: z.string(),
      scientificName: z.string(),
      confidence: z.number(),
    })
    .optional(),
  nearestKnown: z
    .object({
      species: z.string(),
      distance: z.number(),
    })
    .optional(),
  explanation: z.string(),
  modalities: z.array(z.enum(["audio", "image", "video", "metadata"])),
  missingModalities: z.array(z.string()),
  audio: z
    .object({
      durationSec: z.number(),
      windows: z.array(
        z.object({ start: z.number(), end: z.number(), bioProb: z.number() })
      ),
      detections: z.array(
        z.object({
          species: z.string(),
          novel: z.boolean(),
          start: z.number(),
          end: z.number(),
          fLow: z.number(),
          fHigh: z.number(),
          confidence: z.number(),
        })
      ),
    })
    .optional(),
  image: z
    .object({
      qualityScore: z.number(),
      blurred: z.boolean(),
      boxes: z.array(
        z.object({
          x: z.number(),
          y: z.number(),
          w: z.number(),
          h: z.number(),
          label: z.string(),
          confidence: z.number(),
        })
      ),
    })
    .optional(),
  video: z
    .object({
      durationSec: z.number(),
      segments: z.array(
        z.object({
          start: z.number(),
          end: z.number(),
          decision: z.enum([
            "KNOWN_SPECIES",
            "NOVEL_CANDIDATE",
            "NOISE",
            "AMBIGUOUS",
          ]),
          confidence: z.number(),
          boxes: z
            .array(
              z.object({
                t: z.number(),
                x: z.number(),
                y: z.number(),
                w: z.number(),
                h: z.number(),
                label: z.string(),
                confidence: z.number(),
              })
            )
            .optional(),
        })
      ),
    })
    .optional(),
  novelty: z
    .object({
      score: z.number(),
      sigmaDistance: z.number(),
      threshold: z.number(),
    })
    .optional(),
  fusion: z
    .object({
      audioWeight: z.number(),
      imageWeight: z.number(),
      ecologyWeight: z.number(),
      conflict: z.boolean(),
      resolution: z.string().optional(),
    })
    .optional(),
  ecology: z
    .object({
      plausibility: z.number(),
      status: z.enum(["plausible", "implausible", "surprising-valid"]),
    })
    .optional(),
  clusterId: z.string().optional(),
  priorityScore: z.number().optional(),
  createdAt: z.string(),
});
