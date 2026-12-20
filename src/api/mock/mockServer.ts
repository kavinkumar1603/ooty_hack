import type {
  Capabilities,
  Decision,
  FileExistsResponse,
  JobStatus,
  Observation,
  Stage,
  UploadMetadata,
} from "@/api/types";
import { NILGIRI_SPECIES } from "./species";

interface MockJobRecord {
  jobId: string;
  observationId: string;
  stages: Stage[];
  currentStageIdx: number;
  startedAt: number;
  cancelled: boolean;
  failed: boolean;
  observation: Observation;
}

const jobs = new Map<string, MockJobRecord>();
const observations = new Map<string, Observation>();
const knownHashes = new Set<string>();

// Pre-seed 3 sample observations for the Queue (/jobs)
const SEED_OBS: Observation[] = [
  {
    id: "obs-seed-1",
    decision: "KNOWN_SPECIES",
    confidence: 0.92,
    topPrediction: {
      species: "Nilgiri Laughingthrush",
      scientificName: "Montecincla cachinnans",
      confidence: 0.92,
    },
    explanation:
      "Acoustic and visual embeddings align closely with Nilgiri Laughingthrush (Montecincla cachinnans) at 92% confidence, consistent with shola forest habitat.",
    modalities: ["audio", "image", "metadata"],
    missingModalities: [],
    novelty: { score: 0.18, sigmaDistance: 0.82, threshold: 2.4 },
    fusion: {
      audioWeight: 0.55,
      imageWeight: 0.35,
      ecologyWeight: 0.25,
      conflict: false,
    },
    ecology: { plausibility: 0.94, status: "plausible" },
    createdAt: new Date(Date.now() - 18 * 60_000).toISOString(),
    metadata: { siteId: "Nilgiri North — Shola Ridge", habitat: "shola forest" },
  },
  {
    id: "obs-seed-2",
    decision: "NOVEL_CANDIDATE",
    confidence: 0.84,
    nearestKnown: { species: "Malabar Whistling Thrush", distance: 3.45 },
    explanation:
      "Signal sits 3.45σ outside known species clusters (threshold 2.4σ). Not forced into a known label—flagged for specialist review.",
    modalities: ["audio", "video", "metadata"],
    missingModalities: [],
    video: {
      durationSec: 6,
      segments: [
        { start: 0, end: 1.5, decision: "NOISE", confidence: 0.78, boxes: [] },
        {
          start: 1.5,
          end: 3.5,
          decision: "NOVEL_CANDIDATE",
          confidence: 0.84,
          boxes: [
            {
              t: 2.5,
              x: 0.35,
              y: 0.32,
              w: 0.24,
              h: 0.32,
              label: "Novel candidate",
              confidence: 0.84,
            },
          ],
        },
        {
          start: 3.5,
          end: 6,
          decision: "AMBIGUOUS",
          confidence: 0.52,
          boxes: [],
        },
      ],
    },
    novelty: { score: 0.77, sigmaDistance: 3.45, threshold: 2.4 },
    fusion: {
      audioWeight: 0.5,
      imageWeight: 0.35,
      ecologyWeight: 0.25,
      conflict: false,
    },
    ecology: { plausibility: 0.81, status: "surprising-valid" },
    createdAt: new Date(Date.now() - 9 * 60_000).toISOString(),
    metadata: { siteId: "Avalanche Valley — Stream 04", habitat: "riparian" },
  },
  {
    id: "obs-seed-3",
    decision: "NOISE",
    confidence: 0.89,
    explanation:
      "Energy profile is dominated by abiotic wind/rain interference with no coherent biological structure above the noise gate.",
    modalities: ["audio"],
    missingModalities: ["image"],
    novelty: { score: 0.38, sigmaDistance: 1.72, threshold: 2.4 },
    ecology: { plausibility: 0.5, status: "plausible" },
    createdAt: new Date(Date.now() - 4 * 60_000).toISOString(),
    metadata: { siteId: "Mukurthi — High Grassland", habitat: "grassland" },
  },
];

for (const obs of SEED_OBS) {
  observations.set(obs.id, obs);
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRand(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function pickDecision(rand: () => number): Decision {
  const r = rand();
  if (r < 0.5) return "KNOWN_SPECIES";
  if (r < 0.7) return "NOVEL_CANDIDATE";
  if (r < 0.85) return "NOISE";
  return "AMBIGUOUS";
}

function buildDeterministicObservation(
  id: string,
  seedKey: string,
  modalities: ("audio" | "image" | "video" | "metadata")[],
  metadata: UploadMetadata,
  durationSec = 8
): Observation {
  const rand = seededRand(hashSeed(seedKey));
  const decision = pickDecision(rand);
  const species =
    NILGIRI_SPECIES[Math.floor(rand() * NILGIRI_SPECIES.length)] ??
    NILGIRI_SPECIES[0]!;
  const nearest =
    NILGIRI_SPECIES[Math.floor(rand() * NILGIRI_SPECIES.length)] ??
    NILGIRI_SPECIES[1]!;

  const confidence =
    decision === "KNOWN_SPECIES"
      ? 0.78 + rand() * 0.2
      : decision === "NOVEL_CANDIDATE"
        ? 0.72 + rand() * 0.22
        : decision === "NOISE"
          ? 0.81 + rand() * 0.16
          : 0.42 + rand() * 0.18;

  const threshold = 2.4;
  const sigmaDistance =
    decision === "NOVEL_CANDIDATE"
      ? threshold + 0.6 + rand() * 1.8
      : decision === "KNOWN_SPECIES"
        ? 0.4 + rand() * 1.1
        : 1.6 + rand() * 0.7;

  const explanationMap: Record<Decision, string> = {
    KNOWN_SPECIES: `Acoustic and visual embeddings align closely with ${species.common} (${species.scientific}) at ${(confidence * 100).toFixed(0)}% confidence, consistent with ${metadata.habitat ?? species.habitat} habitat.`,
    NOVEL_CANDIDATE: `Signal sits ${sigmaDistance.toFixed(1)}σ outside known species clusters (threshold ${threshold.toFixed(1)}σ). Not forced into a known label—flagged for specialist review.`,
    NOISE: `Energy profile is dominated by abiotic wind/rain interference with no coherent biological structure above the noise gate.`,
    AMBIGUOUS: `Partial biological signal detected, but overlapping canopy noise and low SNR prevent a confident species or novelty assignment.`,
  };

  const hasAudio = modalities.includes("audio");
  const hasImage = modalities.includes("image");
  const hasVideo = modalities.includes("video");

  const missingModalities: string[] = [];
  if (!hasAudio && !hasVideo) missingModalities.push("audio");
  if (!hasImage && !hasVideo) missingModalities.push("image");

  const obs: Observation = {
    id,
    decision,
    confidence: Number(confidence.toFixed(3)),
    topPrediction:
      decision === "KNOWN_SPECIES"
        ? {
            species: species.common,
            scientificName: species.scientific,
            confidence: Number(confidence.toFixed(3)),
          }
        : undefined,
    nearestKnown:
      decision === "NOVEL_CANDIDATE" || decision === "AMBIGUOUS"
        ? {
            species: nearest.common,
            distance: Number(sigmaDistance.toFixed(2)),
          }
        : undefined,
    explanation: explanationMap[decision],
    modalities,
    missingModalities,
    novelty: {
      score: Number(Math.min(0.99, sigmaDistance / 4.5).toFixed(3)),
      sigmaDistance: Number(sigmaDistance.toFixed(2)),
      threshold,
    },
    fusion: {
      audioWeight: hasAudio ? 0.55 : 0.15,
      imageWeight: hasImage || hasVideo ? 0.35 : 0.1,
      ecologyWeight: 0.25,
      conflict: decision === "AMBIGUOUS",
      resolution:
        decision === "AMBIGUOUS"
          ? "Audio and visual cues diverged; deferred to ambiguous."
          : undefined,
    },
    ecology: {
      plausibility: decision === "NOISE" ? 0.5 : 0.78 + rand() * 0.2,
      status:
        decision === "NOVEL_CANDIDATE" ? "surprising-valid" : "plausible",
    },
    createdAt: new Date().toISOString(),
    metadata,
  };

  if (hasAudio) {
    const windows = Array.from({ length: 6 }, (_, i) => ({
      start: (durationSec / 6) * i,
      end: (durationSec / 6) * (i + 1),
      bioProb:
        decision === "NOISE" ? 0.1 + rand() * 0.2 : 0.45 + rand() * 0.5,
    }));
    obs.audio = {
      durationSec,
      windows,
      detections:
        decision === "NOISE"
          ? []
          : [
              {
                species:
                  decision === "NOVEL_CANDIDATE"
                    ? "Unfamiliar call"
                    : species.common,
                novel: decision === "NOVEL_CANDIDATE",
                start: durationSec * 0.15,
                end: durationSec * 0.42,
                fLow: 1800,
                fHigh: 4200,
                confidence: Number(confidence.toFixed(2)),
              },
            ],
    };
  }

  if (hasImage) {
    obs.image = {
      qualityScore: 0.72 + rand() * 0.24,
      blurred: false,
      boxes:
        decision === "NOISE"
          ? []
          : [
              {
                x: 0.32,
                y: 0.28,
                w: 0.34,
                h: 0.42,
                label:
                  decision === "NOVEL_CANDIDATE"
                    ? "Novel candidate"
                    : species.common,
                confidence: Number(confidence.toFixed(2)),
              },
            ],
    };
  }

  if (hasVideo) {
    const segCount = 4;
    const segLen = durationSec / segCount;
    obs.video = {
      durationSec,
      segments: Array.from({ length: segCount }, (_, i) => {
        const segDecision: Decision =
          i === 1 && decision === "NOVEL_CANDIDATE"
            ? "NOVEL_CANDIDATE"
            : i === 2
              ? decision
              : i === 0
                ? "NOISE"
                : "KNOWN_SPECIES";
        return {
          start: Number((i * segLen).toFixed(2)),
          end: Number(((i + 1) * segLen).toFixed(2)),
          decision: segDecision,
          confidence: Number((0.65 + rand() * 0.3).toFixed(2)),
          boxes:
            segDecision === "NOISE"
              ? []
              : [
                  {
                    t: Number(((i + 0.5) * segLen).toFixed(2)),
                    x: 0.22 + i * 0.1,
                    y: 0.34,
                    w: 0.24,
                    h: 0.32,
                    label:
                      segDecision === "NOVEL_CANDIDATE"
                        ? "Novel candidate"
                        : species.common,
                    confidence: Number((0.7 + rand() * 0.25).toFixed(2)),
                  },
                ],
        };
      }),
    };
  }

  return obs;
}

export const mockServer = {
  getCapabilities(videoSupported = false): Capabilities {
    return {
      supports: {
        video: videoSupported,
        batch: true,
        resumable: false,
      },
      limits: {
        maxFileBytes: 300 * 1024 * 1024,
        maxBatchFiles: 20,
      },
    };
  },

  checkFileExists(hash: string): FileExistsResponse {
    return {
      exists: knownHashes.has(hash),
    };
  },

  submitObservation(params: {
    seedKey: string;
    modalities: ("audio" | "image" | "video" | "metadata")[];
    metadata: UploadMetadata;
    durationSec?: number;
    hasVideo?: boolean;
    hashes?: string[];
  }): { jobId: string } {
    for (const h of params.hashes ?? []) {
      knownHashes.add(h);
    }

    const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const observationId = `obs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const stages: Stage[] = params.hasVideo
      ? [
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
        ]
      : [
          "queued",
          "preprocessing",
          "noise_gate",
          "embedding",
          "open_set",
          "fusion",
          "ecology",
          "explanation",
          "done",
        ];

    const observation = buildDeterministicObservation(
      observationId,
      params.seedKey,
      params.modalities,
      params.metadata,
      params.durationSec ?? 6
    );
    observations.set(observationId, observation);

    jobs.set(jobId, {
      jobId,
      observationId,
      stages,
      currentStageIdx: 0,
      startedAt: Date.now(),
      cancelled: false,
      failed: false,
      observation,
    });

    return { jobId };
  },

  getJobStatus(jobId: string): JobStatus {
    const rec = jobs.get(jobId);
    if (!rec) {
      return {
        jobId,
        stage: "failed",
        progress: 0,
        error: {
          code: "NOT_FOUND",
          message: "Job not found",
          retryable: false,
        },
      };
    }

    if (rec.cancelled) {
      return { jobId, stage: "cancelled", progress: 0 };
    }

    const elapsedSec = (Date.now() - rec.startedAt) / 1000;
    const stepIdx = Math.min(
      rec.stages.length - 1,
      Math.floor(elapsedSec / 0.75)
    );
    rec.currentStageIdx = stepIdx;
    const stage = rec.stages[stepIdx] ?? "done";
    const progress =
      stage === "done" ? 1 : stepIdx / Math.max(1, rec.stages.length - 1);

    return {
      jobId,
      stage,
      progress: Number(progress.toFixed(2)),
      observationId: stage === "done" ? rec.observationId : undefined,
    };
  },

  cancelJob(jobId: string): void {
    const rec = jobs.get(jobId);
    if (rec) rec.cancelled = true;
  },

  getObservation(id: string): Observation | null {
    return observations.get(id) ?? null;
  },
};
