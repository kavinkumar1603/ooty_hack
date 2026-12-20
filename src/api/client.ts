import axios, { type AxiosProgressEvent } from "axios";
import { usePrefsStore } from "@/store/prefsStore";
import {
  CapabilitiesSchema,
  JobStatusSchema,
  ObservationSchema,
  type Capabilities,
  type FileExistsResponse,
  type JobStatus,
  type Observation,
  type UploadMetadata,
} from "./types";
import { mockServer } from "./mock/mockServer";

function getBaseUrl(): string {
  return usePrefsStore.getState().apiBaseUrl.replace(/\/$/, "");
}

function isMock(): boolean {
  return usePrefsStore.getState().useMock;
}

export const apiClient = {
  async getCapabilities(): Promise<Capabilities> {
    if (isMock()) {
      const strategy = usePrefsStore.getState().videoStrategy;
      return mockServer.getCapabilities(strategy === "server");
    }
    const { data } = await axios.get<unknown>(`${getBaseUrl()}/api/capabilities`);
    return CapabilitiesSchema.parse(data);
  },

  async checkFileExists(hash: string): Promise<FileExistsResponse> {
    if (isMock()) {
      return mockServer.checkFileExists(hash);
    }
    const { data } = await axios.get<FileExistsResponse>(
      `${getBaseUrl()}/api/files/exists`,
      { params: { hash } }
    );
    return data;
  },

  async analyzeObservation(params: {
    audio?: File;
    image?: File;
    video?: File;
    frames?: File[];
    frameTimes?: number[];
    metadata: UploadMetadata;
    hashes?: string[];
    durationSec?: number;
    hasVideo?: boolean;
    seedKey: string;
    signal?: AbortSignal;
    onUploadProgress?: (ratio: number) => void;
  }): Promise<{ jobId: string }> {
    if (isMock()) {
      // Simulate realistic byte upload progress with jitter
      const totalSteps = 10;
      for (let i = 1; i <= totalSteps; i++) {
        if (params.signal?.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }
        await new Promise((r) => setTimeout(r, 90 + Math.random() * 80));
        params.onUploadProgress?.(i / totalSteps);
      }

      if (usePrefsStore.getState().simulateErrors && Math.random() < 0.65) {
        const err = new Error("Simulated network interruption (503)");
        (err as Error & { retryable?: boolean }).retryable = true;
        throw err;
      }

      const modalities: ("audio" | "image" | "video" | "metadata")[] = [];
      if (params.audio) modalities.push("audio");
      if (params.image || (params.frames && params.frames.length > 0))
        modalities.push("image");
      if (params.video || params.hasVideo) modalities.push("video");
      if (Object.keys(params.metadata).length > 0) modalities.push("metadata");

      return mockServer.submitObservation({
        seedKey: params.seedKey,
        modalities,
        metadata: params.metadata,
        durationSec: params.durationSec,
        hasVideo: params.hasVideo,
        hashes: params.hashes,
      });
    }

    const form = new FormData();
    if (params.audio) form.append("audio", params.audio);
    if (params.image) form.append("image", params.image);
    if (params.video) form.append("video", params.video);
    if (params.frames) {
      for (const f of params.frames) {
        form.append("frames", f);
      }
    }
    if (params.frameTimes) {
      form.append("frameTimes", JSON.stringify(params.frameTimes));
    }
    form.append("metadata", JSON.stringify(params.metadata));

    const { data } = await axios.post<{ jobId: string }>(
      `${getBaseUrl()}/api/observations/analyze`,
      form,
      {
        signal: params.signal,
        onUploadProgress: (evt: AxiosProgressEvent) => {
          if (evt.total && evt.total > 0) {
            params.onUploadProgress?.(Math.min(1, evt.loaded / evt.total));
          }
        },
      }
    );
    return data;
  },

  async getJobStatus(jobId: string): Promise<JobStatus> {
    if (isMock()) {
      return mockServer.getJobStatus(jobId);
    }
    const { data } = await axios.get<unknown>(
      `${getBaseUrl()}/api/jobs/${encodeURIComponent(jobId)}`
    );
    return JobStatusSchema.parse(data);
  },

  async cancelJob(jobId: string): Promise<void> {
    if (isMock()) {
      mockServer.cancelJob(jobId);
      return;
    }
    await axios.delete(`${getBaseUrl()}/api/jobs/${encodeURIComponent(jobId)}`);
  },

  async getObservation(id: string): Promise<Observation> {
    if (isMock()) {
      const obs = mockServer.getObservation(id);
      if (!obs) throw new Error("Observation not found");
      return obs;
    }
    const { data } = await axios.get<unknown>(
      `${getBaseUrl()}/api/observations/${encodeURIComponent(id)}`
    );
    return ObservationSchema.parse(data);
  },
};
