import { create } from "zustand";
import { persist } from "zustand/middleware";
import { APP_CONFIG } from "@/config";

export type ThemeMode = "day" | "night";
export type VideoStrategy = "auto" | "server" | "browser";

interface PrefsState {
  theme: ThemeMode;
  useMock: boolean;
  apiBaseUrl: string;
  videoStrategy: VideoStrategy;
  stripLocation: boolean;
  simulateErrors: boolean;
  concurrency: number;
  lastSite: string;
  lastRecorderId: string;
  lastHabitat: string;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setUseMock: (useMock: boolean) => void;
  setApiBaseUrl: (url: string) => void;
  setVideoStrategy: (strategy: VideoStrategy) => void;
  setStripLocation: (strip: boolean) => void;
  setSimulateErrors: (sim: boolean) => void;
  setConcurrency: (n: number) => void;
  setLastFieldDefaults: (site?: string, recorderId?: string, habitat?: string) => void;
}

function getInitialTheme(): ThemeMode {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "night"
      : "day";
  }
  return "day";
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      theme: getInitialTheme(),
      useMock: APP_CONFIG.defaultUseMock,
      apiBaseUrl: APP_CONFIG.defaultApiBaseUrl,
      videoStrategy: "auto",
      stripLocation: true,
      simulateErrors: false,
      concurrency: 2,
      lastSite: "",
      lastRecorderId: "",
      lastHabitat: "",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === "day" ? "night" : "day" })),
      setUseMock: (useMock) => set({ useMock }),
      setApiBaseUrl: (apiBaseUrl) => set({ apiBaseUrl }),
      setVideoStrategy: (videoStrategy) => set({ videoStrategy }),
      setStripLocation: (stripLocation) => set({ stripLocation }),
      setSimulateErrors: (simulateErrors) => set({ simulateErrors }),
      setConcurrency: (concurrency) =>
        set({ concurrency: Math.max(1, Math.min(4, concurrency)) }),
      setLastFieldDefaults: (site, recorderId, habitat) =>
        set((s) => ({
          lastSite: site ?? s.lastSite,
          lastRecorderId: recorderId ?? s.lastRecorderId,
          lastHabitat: habitat ?? s.lastHabitat,
        })),
    }),
    {
      name: "canopyscope-prefs-v1",
    }
  )
);
