import { apiClient } from "./client";
import type { UploadMetadata } from "./types";
import { useQueueStore } from "@/store/queueStore";
import { usePrefsStore } from "@/store/prefsStore";
import { stripImageLocation } from "@/lib/files/exif";
import type { StagedFile } from "@/store/studioStore";

export interface ObservationPayload {
  localId: string;
  label: string;
  files: StagedFile[];
  metadata: UploadMetadata;
}

const activeControllers = new Map<string, AbortController>();

export function cancelLocalUpload(localId: string): void {
  const ctrl = activeControllers.get(localId);
  if (ctrl) {
    ctrl.abort();
    activeControllers.delete(localId);
  }
  const job = useQueueStore.getState().jobs[localId];
  if (job?.jobId) {
    void apiClient.cancelJob(job.jobId);
  }
  useQueueStore.getState().updateJob(localId, {
    stage: "cancelled",
    finishedAt: Date.now(),
  });
}

async function runWithRetry<T>(
  fn: () => Promise<T>,
  localId: string,
  maxRetries = 3
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }
      attempt++;
      if (attempt >= maxRetries) throw err;
      useQueueStore.getState().updateJob(localId, {
        retries: attempt,
        message: `Retrying upload (${attempt}/${maxRetries})…`,
      });
      const backoffMs = 600 * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }
}

async function processSingleObservation(
  payload: ObservationPayload
): Promise<void> {
  const { localId, files, metadata } = payload;
  const controller = new AbortController();
  activeControllers.set(localId, controller);

  const store = useQueueStore.getState();
  const prefs = usePrefsStore.getState();

  try {
    if (!navigator.onLine) {
      store.updateJob(localId, {
        stage: "paused_offline",
        message: "Waiting for network connection…",
      });
      await new Promise<void>((resolve) => {
        const onOnline = () => {
          window.removeEventListener("online", onOnline);
          resolve();
        };
        window.addEventListener("online", onOnline);
      });
    }

    store.updateJob(localId, {
      stage: "uploading",
      uploadProgress: 0,
      message: "Preparing files…",
    });

    const audioFile = files.find((f) => f.kind === "audio")?.file;
    let imageFile = files.find((f) => f.kind === "image")?.file;
    const videoStaged = files.find((f) => f.kind === "video");

    const finalMetadata: UploadMetadata = { ...metadata };
    if (imageFile && prefs.stripLocation) {
      imageFile = await stripImageLocation(imageFile);
      finalMetadata.locationStripped = true;
      delete finalMetadata.lat;
      delete finalMetadata.lng;
    }

    const hashes = files
      .map((f) => f.hash)
      .filter((h): h is string => Boolean(h));
    const seedKey = hashes.join("|") || files.map((f) => f.name).join("|");
    const durationSec =
      videoStaged?.durationSec ??
      files.find((f) => f.kind === "audio")?.durationSec ??
      6;

    const { jobId } = await runWithRetry(
      () =>
        apiClient.analyzeObservation({
          audio: audioFile,
          image: imageFile,
          video: videoStaged?.file,
          metadata: finalMetadata,
          hashes,
          durationSec,
          hasVideo: Boolean(videoStaged),
          seedKey,
          signal: controller.signal,
          onUploadProgress: (ratio) => {
            useQueueStore.getState().updateJob(localId, {
              uploadProgress: ratio,
              message: `Uploading (${Math.round(ratio * 100)}%)…`,
            });
          },
        }),
      localId
    );

    useQueueStore.getState().updateJob(localId, {
      jobId,
      uploadProgress: 1,
      stage: "queued",
      message: "Queued for analysis…",
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    const msg = err instanceof Error ? err.message : "Upload failed";
    useQueueStore.getState().updateJob(localId, {
      stage: "failed",
      error: {
        code: "UPLOAD_ERROR",
        message: msg,
        retryable: true,
      },
      finishedAt: Date.now(),
    });
  } finally {
    activeControllers.delete(localId);
  }
}

export async function enqueueObservations(
  payloads: ObservationPayload[]
): Promise<void> {
  const queueStore = useQueueStore.getState();
  const concurrency = usePrefsStore.getState().concurrency;

  for (const p of payloads) {
    queueStore.addJob({
      localId: p.localId,
      label: p.label,
      fileNames: p.files.map((f) => f.name),
      modalities: Array.from(new Set(p.files.map((f) => f.kind))),
      uploadProgress: 0,
      extractionProgress: 0,
      analysisProgress: 0,
      stage: "uploading",
      retries: 0,
      startedAt: Date.now(),
    });
  }

  let idx = 0;
  const workers = Array.from(
    { length: Math.min(concurrency, payloads.length) },
    async () => {
      while (idx < payloads.length) {
        const current = payloads[idx++];
        if (current) {
          await processSingleObservation(current);
        }
      }
    }
  );
  await Promise.all(workers);
}
