import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Decision, Stage } from "@/api/types";
import type { MediaKind } from "@/config";

export interface QueueJob {
  localId: string;
  jobId?: string;
  observationId?: string;
  label: string;
  fileNames: string[];
  modalities: MediaKind[];
  uploadProgress: number; // 0..1
  extractionProgress: number; // 0..1
  analysisProgress: number; // 0..1
  stage: Stage | "uploading" | "extracting" | "paused_offline";
  message?: string;
  decision?: Decision;
  confidence?: number;
  error?: { code: string; message: string; retryable: boolean };
  retries: number;
  startedAt: number;
  finishedAt?: number;
}

interface QueueState {
  jobs: Record<string, QueueJob>;
  order: string[];
  addJob: (job: QueueJob) => void;
  updateJob: (localId: string, patch: Partial<QueueJob>) => void;
  removeJob: (localId: string) => void;
  clearFinished: () => void;
}

const SEED_JOBS: Record<string, QueueJob> = {
  "seed-job-1": {
    localId: "seed-job-1",
    jobId: "seed-job-1",
    observationId: "obs-seed-1",
    label: "Shola Ridge — Dawn Pair",
    fileNames: ["SHOLA04_dawn_call.wav", "SHOLA04_dawn_frame.png"],
    modalities: ["audio", "image"],
    uploadProgress: 1,
    extractionProgress: 1,
    analysisProgress: 1,
    stage: "done",
    decision: "KNOWN_SPECIES",
    confidence: 0.92,
    retries: 0,
    startedAt: Date.now() - 18 * 60_000,
    finishedAt: Date.now() - 17 * 60_000,
  },
  "seed-job-2": {
    localId: "seed-job-2",
    jobId: "seed-job-2",
    observationId: "obs-seed-2",
    label: "Avalanche Stream — Motion Clip",
    fileNames: ["STREAM04_motion.webm"],
    modalities: ["video"],
    uploadProgress: 1,
    extractionProgress: 1,
    analysisProgress: 1,
    stage: "done",
    decision: "NOVEL_CANDIDATE",
    confidence: 0.84,
    retries: 0,
    startedAt: Date.now() - 9 * 60_000,
    finishedAt: Date.now() - 8 * 60_000,
  },
  "seed-job-3": {
    localId: "seed-job-3",
    jobId: "seed-job-3",
    observationId: "obs-seed-3",
    label: "Mukurthi — Wind Check",
    fileNames: ["MUK02_ridge_wind.wav"],
    modalities: ["audio"],
    uploadProgress: 1,
    extractionProgress: 1,
    analysisProgress: 1,
    stage: "done",
    decision: "NOISE",
    confidence: 0.89,
    retries: 0,
    startedAt: Date.now() - 4 * 60_000,
    finishedAt: Date.now() - 3 * 60_000,
  },
};

export const useQueueStore = create<QueueState>()(
  persist(
    (set) => ({
      jobs: SEED_JOBS,
      order: ["seed-job-3", "seed-job-2", "seed-job-1"],
      addJob: (job) =>
        set((s) => ({
          jobs: { ...s.jobs, [job.localId]: job },
          order: [job.localId, ...s.order],
        })),
      updateJob: (localId, patch) =>
        set((s) => {
          const existing = s.jobs[localId];
          if (!existing) return s;
          return {
            jobs: {
              ...s.jobs,
              [localId]: { ...existing, ...patch },
            },
          };
        }),
      removeJob: (localId) =>
        set((s) => {
          const jobs = { ...s.jobs };
          delete jobs[localId];
          return {
            jobs,
            order: s.order.filter((id) => id !== localId),
          };
        }),
      clearFinished: () =>
        set((s) => {
          const jobs: Record<string, QueueJob> = {};
          const order: string[] = [];
          for (const id of s.order) {
            const j = s.jobs[id];
            if (
              j &&
              j.stage !== "done" &&
              j.stage !== "failed" &&
              j.stage !== "cancelled"
            ) {
              jobs[id] = j;
              order.push(id);
            }
          }
          return { jobs, order };
        }),
    }),
    {
      name: "canopyscope-queue-v1",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
