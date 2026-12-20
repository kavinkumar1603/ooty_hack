import { create } from "zustand";
import type { MediaKind } from "@/config";
import type { UploadMetadata } from "@/api/types";

export interface ValidationIssue {
  id: string;
  severity: "error" | "warning" | "info";
  message: string;
  howToFix?: string;
  acknowledged?: boolean;
}

export interface StagedFile {
  id: string;
  file: File;
  kind: MediaKind;
  name: string;
  size: number;
  mime: string;
  sniffedMime?: string;
  hash?: string;
  objectUrl: string;
  durationSec?: number;
  width?: number;
  height?: number;
  hasAudioTrack?: boolean;
  timestamp?: number; // epoch ms
  timestampSource?: "exif" | "file" | "manual";
  exifLat?: number;
  exifLng?: number;
  cameraModel?: string;
  issues: ValidationIssue[];
  status: "validating" | "ready" | "error";
  selectedKeyframes?: number[]; // timestamps in sec for video
  observationId: string;
}

export interface ObservationGroup {
  id: string;
  label: string;
  metadata: UploadMetadata;
  proposedPairReason?: string;
  pairConfirmed?: boolean;
}

interface StudioState {
  files: Record<string, StagedFile>;
  observations: Record<string, ObservationGroup>;
  observationOrder: string[];
  selectedFileId: string | null;
  selectedObservationId: string | null;
  addFiles: (newFiles: StagedFile[], newObservations: ObservationGroup[]) => void;
  updateFile: (id: string, patch: Partial<StagedFile>) => void;
  acknowledgeWarning: (fileId: string, issueId: string) => void;
  removeFile: (id: string) => void;
  clearAll: () => void;
  selectFile: (id: string | null) => void;
  selectObservation: (id: string | null) => void;
  updateMetadata: (obsId: string, patch: Partial<UploadMetadata>) => void;
  copyMetadataToAll: (sourceObsId: string) => void;
  moveFileToObservation: (fileId: string, targetObsId: string | "new") => void;
  confirmPair: (obsId: string, accept: boolean) => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  files: {},
  observations: {},
  observationOrder: [],
  selectedFileId: null,
  selectedObservationId: null,

  addFiles: (newFiles, newObservations) =>
    set((state) => {
      const files = { ...state.files };
      const observations = { ...state.observations };
      const observationOrder = [...state.observationOrder];

      for (const obs of newObservations) {
        if (!observations[obs.id]) {
          observations[obs.id] = obs;
          observationOrder.push(obs.id);
        }
      }
      for (const f of newFiles) {
        files[f.id] = f;
      }

      const firstNew = newFiles[0];
      return {
        files,
        observations,
        observationOrder,
        selectedFileId: state.selectedFileId ?? firstNew?.id ?? null,
        selectedObservationId:
          state.selectedObservationId ?? firstNew?.observationId ?? null,
      };
    }),

  updateFile: (id, patch) =>
    set((state) => {
      const existing = state.files[id];
      if (!existing) return state;
      return {
        files: {
          ...state.files,
          [id]: { ...existing, ...patch },
        },
      };
    }),

  acknowledgeWarning: (fileId, issueId) =>
    set((state) => {
      const f = state.files[fileId];
      if (!f) return state;
      return {
        files: {
          ...state.files,
          [fileId]: {
            ...f,
            issues: f.issues.map((iss) =>
              iss.id === issueId ? { ...iss, acknowledged: true } : iss
            ),
          },
        },
      };
    }),

  removeFile: (id) =>
    set((state) => {
      const target = state.files[id];
      if (!target) return state;
      URL.revokeObjectURL(target.objectUrl);

      const files = { ...state.files };
      delete files[id];

      const remainingInObs = Object.values(files).filter(
        (f) => f.observationId === target.observationId
      );
      const observations = { ...state.observations };
      let observationOrder = state.observationOrder;

      if (remainingInObs.length === 0) {
        delete observations[target.observationId];
        observationOrder = observationOrder.filter(
          (oid) => oid !== target.observationId
        );
      }

      const nextFile = Object.values(files)[0] ?? null;
      return {
        files,
        observations,
        observationOrder,
        selectedFileId:
          state.selectedFileId === id
            ? nextFile?.id ?? null
            : state.selectedFileId,
        selectedObservationId:
          state.selectedObservationId === target.observationId &&
          remainingInObs.length === 0
            ? nextFile?.observationId ?? null
            : state.selectedObservationId,
      };
    }),

  clearAll: () => {
    const current = get().files;
    for (const f of Object.values(current)) {
      URL.revokeObjectURL(f.objectUrl);
    }
    set({
      files: {},
      observations: {},
      observationOrder: [],
      selectedFileId: null,
      selectedObservationId: null,
    });
  },

  selectFile: (id) =>
    set((state) => ({
      selectedFileId: id,
      selectedObservationId: id
        ? state.files[id]?.observationId ?? state.selectedObservationId
        : state.selectedObservationId,
    })),

  selectObservation: (id) => set({ selectedObservationId: id }),

  updateMetadata: (obsId, patch) =>
    set((state) => {
      const obs = state.observations[obsId];
      if (!obs) return state;
      return {
        observations: {
          ...state.observations,
          [obsId]: {
            ...obs,
            metadata: { ...obs.metadata, ...patch },
          },
        },
      };
    }),

  copyMetadataToAll: (sourceObsId) =>
    set((state) => {
      const source = state.observations[sourceObsId];
      if (!source) return state;
      const updated = { ...state.observations };
      for (const oid of Object.keys(updated)) {
        const target = updated[oid];
        if (target && oid !== sourceObsId) {
          updated[oid] = {
            ...target,
            metadata: {
              ...target.metadata,
              siteId: source.metadata.siteId,
              recorderId: source.metadata.recorderId,
              habitat: source.metadata.habitat,
              altitudeM: source.metadata.altitudeM,
              tempC: source.metadata.tempC,
              humidity: source.metadata.humidity,
            },
          };
        }
      }
      return { observations: updated };
    }),

  moveFileToObservation: (fileId, targetObsId) =>
    set((state) => {
      const file = state.files[fileId];
      if (!file) return state;

      const observations = { ...state.observations };
      let observationOrder = [...state.observationOrder];
      let destObsId = targetObsId;

      if (targetObsId === "new") {
        destObsId = `obs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        observations[destObsId] = {
          id: destObsId,
          label: `Observation ${observationOrder.length + 1}`,
          metadata: {
            timestamp: file.timestamp
              ? new Date(file.timestamp).toISOString().slice(0, 16)
              : undefined,
            timestampSource: file.timestampSource,
            lat: file.exifLat,
            lng: file.exifLng,
          },
        };
        observationOrder.push(destObsId);
      } else {
        const targetFiles = Object.values(state.files).filter(
          (f) => f.observationId === targetObsId && f.id !== fileId
        );
        if (targetFiles.some((f) => f.kind === file.kind)) {
          return state; // max 1 per modality per observation
        }
      }

      const oldObsId = file.observationId;
      const files = {
        ...state.files,
        [fileId]: { ...file, observationId: destObsId },
      };

      const remainingOld = Object.values(files).filter(
        (f) => f.observationId === oldObsId
      );
      if (remainingOld.length === 0 && oldObsId !== destObsId) {
        delete observations[oldObsId];
        observationOrder = observationOrder.filter((o) => o !== oldObsId);
      }

      return {
        files,
        observations,
        observationOrder,
        selectedObservationId: destObsId,
      };
    }),

  confirmPair: (obsId, accept) =>
    set((state) => {
      const obs = state.observations[obsId];
      if (!obs) return state;
      if (accept) {
        return {
          observations: {
            ...state.observations,
            [obsId]: {
              ...obs,
              pairConfirmed: true,
              proposedPairReason: undefined,
            },
          },
        };
      }
      // Split into separate observations
      const obsFiles = Object.values(state.files).filter(
        (f) => f.observationId === obsId
      );
      if (obsFiles.length <= 1) return state;

      const files = { ...state.files };
      const observations = { ...state.observations };
      const observationOrder = [...state.observationOrder];

      obsFiles.slice(1).forEach((f, idx) => {
        const newObsId = `obs-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
        observations[newObsId] = {
          id: newObsId,
          label: `Observation ${observationOrder.length + 1}`,
          metadata: { ...obs.metadata },
        };
        observationOrder.push(newObsId);
        files[f.id] = { ...f, observationId: newObsId };
      });

      observations[obsId] = {
        ...obs,
        proposedPairReason: undefined,
        pairConfirmed: false,
      };

      return { files, observations, observationOrder };
    }),
}));
