import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { APP_CONFIG, type MediaKind } from "@/config";
import {
  useStudioStore,
  type ObservationGroup,
  type StagedFile,
} from "@/store/studioStore";
import { useQueueStore } from "@/store/queueStore";
import { usePrefsStore } from "@/store/prefsStore";
import { validateFile } from "@/lib/files/validate";
import { proposeObservationGroups } from "@/lib/files/pair";
import { kindFromExtension, kindFromMime } from "@/lib/files/sniff";
import { apiClient } from "@/api/client";
import { enqueueObservations } from "@/api/uploadEngine";
import {
  createSampleAudioFile,
  createSampleImageFile,
  createSampleVideoFile,
} from "@/api/mock/samples";
import { formatBytes, formatDuration } from "@/lib/format";
import { AudioRecorderModal } from "@/components/upload/AudioRecorderModal";
import { AudioPreview } from "@/components/preview/AudioPreview";
import { ImagePreview } from "@/components/preview/ImagePreview";
import { VideoPreview } from "@/components/preview/VideoPreview";
import { LiveJobCard } from "@/components/results/LiveJobCard";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import {
  SoundIcon,
  SightIcon,
  MotionIcon,
} from "@/components/icons/FieldIcons";
import clsx from "clsx";

export function StudioPage() {
  const {
    files,
    observations,
    observationOrder,
    addFiles,
    updateFile,
    removeFile,
    clearAll,
  } = useStudioStore();
  const jobs = useQueueStore((s) => s.jobs);
  const { lastSite, lastRecorderId, lastHabitat } = usePrefsStore();

  const [recorderOpen, setRecorderOpen] = useState(false);
  const [globalDrag, setGlobalDrag] = useState(false);
  const [currentRunIds, setCurrentRunIds] = useState<string[]>([]);
  const [selectedByKind, setSelectedByKind] = useState<
    Record<MediaKind, string | null>
  >({ audio: null, image: null, video: null });

  const handleIncomingFiles = useCallback(
    async (incoming: File[], hintKind?: MediaKind) => {
      const existingList = Object.values(useStudioStore.getState().files);
      if (existingList.length + incoming.length > APP_CONFIG.limits.batch.maxFiles) {
        return;
      }

      const existingHashes = new Set(
        existingList.map((f) => f.hash).filter((h): h is string => Boolean(h))
      );

      const stagedBatch: StagedFile[] = incoming.map((file) => {
        const kind: MediaKind =
          hintKind ??
          kindFromMime(file.type) ??
          kindFromExtension(file.name) ??
          "image";
        return {
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          kind,
          name: file.name,
          size: file.size,
          mime: file.type || "application/octet-stream",
          objectUrl: URL.createObjectURL(file),
          timestamp: file.lastModified,
          timestampSource: "file",
          issues: [],
          status: "validating",
          observationId: "",
        };
      });

      const proposed = proposeObservationGroups(
        stagedBatch.map((f) => ({
          id: f.id,
          name: f.name,
          kind: f.kind,
          timestamp: f.timestamp,
        }))
      );

      const newObservations: ObservationGroup[] = proposed.map((g, idx) => {
        const obsId = `obs-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
        const first = stagedBatch.find((f) => f.id === g.itemIds[0]);
        for (const itemId of g.itemIds) {
          const target = stagedBatch.find((f) => f.id === itemId);
          if (target) target.observationId = obsId;
        }
        return {
          id: obsId,
          label: `Observation ${useStudioStore.getState().observationOrder.length + idx + 1}`,
          proposedPairReason: g.reason,
          metadata: {
            siteId: lastSite || undefined,
            recorderId: lastRecorderId || undefined,
            habitat: lastHabitat || undefined,
            timestamp: first?.timestamp
              ? new Date(first.timestamp).toISOString().slice(0, 16)
              : undefined,
            timestampSource: first?.timestampSource,
          },
        };
      });

      addFiles(stagedBatch, newObservations);

      // Auto-select the first newly added file per section
      setSelectedByKind((prev) => {
        const next = { ...prev };
        for (const sf of stagedBatch) {
          if (!next[sf.kind]) next[sf.kind] = sf.id;
        }
        return next;
      });

      for (const sf of stagedBatch) {
        const res = await validateFile(sf.file, existingHashes, async (hash) => {
          const resp = await apiClient.checkFileExists(hash);
          return resp.exists;
        });
        existingHashes.add(res.hash);
        updateFile(sf.id, {
          kind: res.kind,
          sniffedMime: res.sniffedMime,
          hash: res.hash,
          durationSec: res.durationSec,
          width: res.width,
          height: res.height,
          hasAudioTrack: res.hasAudioTrack,
          timestamp: res.timestamp,
          timestampSource: res.timestampSource,
          exifLat: res.exifLat,
          exifLng: res.exifLng,
          cameraModel: res.cameraModel,
          issues: res.issues,
          status: res.status,
        });
      }
    },
    [addFiles, updateFile, lastSite, lastRecorderId, lastHabitat]
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const pasted = Array.from(e.clipboardData?.files ?? []);
      if (pasted.length > 0) void handleIncomingFiles(pasted);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleIncomingFiles]);

  const handleLoadSample = async (kind: MediaKind) => {
    if (kind === "audio") {
      await handleIncomingFiles([createSampleAudioFile()], "audio");
    } else if (kind === "image") {
      await handleIncomingFiles([await createSampleImageFile()], "image");
    } else {
      await handleIncomingFiles([await createSampleVideoFile()], "video");
    }
  };

  const stagedList = Object.values(files);
  const totalBytes = stagedList.reduce((acc, f) => acc + f.size, 0);

  const analyseSection = (kind: MediaKind) => {
    const ready = stagedList.filter(
      (f) => f.kind === kind && f.status === "ready"
    );
    if (ready.length === 0) return;
    const payloads = ready.map((f) => ({
      localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `${kind.toUpperCase()} — ${f.name}`,
      files: [f],
      metadata: observations[f.observationId]?.metadata ?? {},
    }));
    setCurrentRunIds((prev) => [...payloads.map((p) => p.localId), ...prev]);
    void enqueueObservations(payloads);
    setTimeout(() => {
      document
        .getElementById("analysis-report")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const analyseAll = () => {
    const valid = observationOrder
      .map((obsId) => {
        const obs = observations[obsId];
        const obsFiles = stagedList.filter((f) => f.observationId === obsId);
        const allReady =
          obsFiles.length > 0 && obsFiles.every((f) => f.status === "ready");
        return obs && allReady ? { obs, files: obsFiles } : null;
      })
      .filter((x): x is { obs: ObservationGroup; files: StagedFile[] } =>
        Boolean(x)
      );
    if (valid.length === 0) return;
    const payloads = valid.map(({ obs, files: obsFiles }) => ({
      localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: obs.label,
      files: obsFiles,
      metadata: obs.metadata,
    }));
    setCurrentRunIds((prev) => [...payloads.map((p) => p.localId), ...prev]);
    void enqueueObservations(payloads);
    setTimeout(() => {
      document
        .getElementById("analysis-report")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const sections: {
    index: string;
    kind: MediaKind;
    title: string;
    subtitle: string;
    exts: string;
    accept: string;
    buttonLabel: string;
    image: string;
    layout: "media-left" | "media-right" | "banner-top";
    Icon: typeof SoundIcon;
  }[] = [
    {
      index: "01",
      kind: "audio",
      title: "Audio Analysis",
      subtitle:
        "Inspect waveforms, mel spectrograms, loudness, and acoustic novelty.",
      exts: "WAV · MP3 · FLAC · OGG · M4A · max 50 MB",
      accept: "audio/*,.wav,.mp3,.flac,.ogg,.m4a,.aac,.webm",
      buttonLabel: "Analyse Audio",
      image: "/images/hero-acoustic.jpg",
      layout: "media-left",
      Icon: SoundIcon,
    },
    {
      index: "02",
      kind: "image",
      title: "Image Analysis",
      subtitle:
        "Review camera-trap frames with zoom, blur/exposure scoring, and EXIF strip.",
      exts: "JPG · PNG · WEBP · HEIC · max 15 MB",
      accept: "image/*,.jpg,.jpeg,.png,.webp,.heic",
      buttonLabel: "Analyse Image",
      image: "/images/hero-sight.jpg",
      layout: "media-right",
      Icon: SightIcon,
    },
    {
      index: "03",
      kind: "video",
      title: "Video Analysis",
      subtitle:
        "Extract keyframes, check audio track, and build synced detection timelines.",
      exts: "MP4 · MOV · WEBM · MKV · max 300 MB",
      accept: "video/*,.mp4,.mov,.webm,.mkv",
      buttonLabel: "Analyse Video",
      image: "/images/hero-motion.jpg",
      layout: "banner-top",
      Icon: MotionIcon,
    },
  ];

  const totalReady = stagedList.filter((f) => f.status === "ready").length;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setGlobalDrag(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setGlobalDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setGlobalDrag(false);
        const dropped = Array.from(e.dataTransfer.files);
        if (dropped.length > 0) void handleIncomingFiles(dropped);
      }}
      className="min-h-[calc(100vh-4rem)] bg-[var(--surface)] pb-28"
    >
      <AnimatePresence>
        {globalDrag && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0D1210]/88 backdrop-blur-md"
          >
            <div className="rounded-2xl border-2 border-dashed border-[#24A17B] px-12 py-10 text-center text-white">
              <p className="font-mono text-xs uppercase tracking-widest text-[#24A17B]">
                Smart Drop
              </p>
              <p className="mt-2 font-display text-2xl font-bold">
                Release to route into the right section
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Command Bar Header */}
      <section className="border-b border-[var(--hairline)] bg-[var(--surface-elevated)] px-5 py-6 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              ← Home
            </Link>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Analysis Studio
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Analyse audio, images, and video independently — reports appear
              below on this page.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sections.map((s) => (
              <a
                key={s.kind}
                href={`#section-${s.kind}`}
                className="rounded-full border border-[var(--hairline-strong)] px-3.5 py-1.5 font-mono text-[11px] hover:bg-[var(--surface-muted)]"
              >
                {s.index} {s.kind}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Three Distinctly Laid-Out Modality Sections (same structure, different placement & visual impact) */}
      <div className="mx-auto max-w-6xl space-y-10 px-5 pt-8 sm:px-8">
        {sections.map((sec) => {
          const sectionFiles = stagedList.filter((f) => f.kind === sec.kind);
          const readyCount = sectionFiles.filter(
            (f) => f.status === "ready"
          ).length;
          const activeId = selectedByKind[sec.kind];
          const selected =
            sectionFiles.find((f) => f.id === activeId) ?? sectionFiles[0];
          const inputId = `section-input-${sec.kind}`;

          const visualBanner = (
            <div
              className={clsx(
                "relative overflow-hidden bg-[#0D1210] text-white",
                sec.layout === "banner-top"
                  ? "min-h-[210px] w-full"
                  : "min-h-[260px] lg:col-span-4 lg:min-h-full"
              )}
            >
              <img
                src={sec.image}
                alt={sec.title}
                className="h-full w-full object-cover opacity-80"
              />
              <div
                aria-hidden="true"
                className={clsx(
                  "absolute inset-0",
                  sec.layout === "banner-top"
                    ? "bg-gradient-to-r from-[#0D1210]/90 via-[#0D1210]/55 to-[#0D1210]/80"
                    : "bg-gradient-to-t from-[#0D1210]/92 via-[#0D1210]/40 to-[#0D1210]/25"
                )}
              />
              <div
                className={clsx(
                  "absolute inset-0 flex p-6",
                  sec.layout === "banner-top"
                    ? "flex-col justify-between sm:flex-row sm:items-end"
                    : "flex-col justify-between"
                )}
              >
                <div className="flex items-start justify-between">
                  <span className="hero-index-outline text-5xl leading-none tabular-nums">
                    {sec.index}
                  </span>
                  {sec.layout !== "banner-top" && (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-[#24A17B] backdrop-blur-md">
                      <sec.Icon className="h-4 w-4" />
                    </span>
                  )}
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#24A17B] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0D1210]">
                    {sec.kind}
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
                    {sec.title}
                  </h2>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-white/80">
                    {sec.subtitle}
                  </p>
                </div>
              </div>
            </div>
          );

          const workspacePane = (
            <div
              className={clsx(
                "flex flex-col justify-between p-6",
                sec.layout === "banner-top" ? "w-full" : "lg:col-span-8"
              )}
            >
              {/* Consistent Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-4">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {sectionFiles.length}{" "}
                  {sectionFiles.length === 1 ? "file" : "files"} staged
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleLoadSample(sec.kind)}
                    className="rounded-full border border-[var(--hairline-strong)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
                  >
                    Use sample
                  </button>
                  {sec.kind === "audio" && (
                    <button
                      type="button"
                      onClick={() => setRecorderOpen(true)}
                      className="rounded-full border border-[var(--hairline-strong)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
                    >
                      ● Record
                    </button>
                  )}
                  <label
                    htmlFor={inputId}
                    className="cursor-pointer rounded-full bg-[var(--olive)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--olive-deep)]"
                  >
                    Browse
                  </label>
                  <button
                    type="button"
                    disabled={readyCount === 0}
                    onClick={() => analyseSection(sec.kind)}
                    className="rounded-full bg-[#24A17B] px-4 py-1.5 text-xs font-bold text-[#0D1210] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {sec.buttonLabel} ({readyCount}) →
                  </button>
                  <input
                    id={inputId}
                    type="file"
                    multiple
                    accept={sec.accept}
                    className="hidden"
                    onChange={(e) => {
                      const list = Array.from(e.target.files ?? []);
                      if (list.length > 0)
                        void handleIncomingFiles(list, sec.kind);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>

              {/* Dropzone or File List + Preview */}
              <div className="mt-5 flex-1">
                {sectionFiles.length === 0 ? (
                  <label
                    htmlFor={inputId}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--hairline-strong)] bg-[var(--surface-subtle)] py-14 text-center transition-colors hover:border-[var(--leaf)]"
                  >
                    <sec.Icon className="mb-2 h-6 w-6 text-[var(--leaf)] opacity-80" />
                    <p className="text-sm font-medium">
                      Drop {sec.kind} files here or click to browse
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                      {sec.exts}
                    </p>
                  </label>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                    <div className="space-y-2 md:col-span-5">
                      {sectionFiles.map((f) => {
                        const isSel = selected?.id === f.id;
                        return (
                          <div
                            key={f.id}
                            onClick={() =>
                              setSelectedByKind((prev) => ({
                                ...prev,
                                [sec.kind]: f.id,
                              }))
                            }
                            className={clsx(
                              "flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors",
                              isSel
                                ? "border-[var(--leaf)] bg-[var(--surface-subtle)]"
                                : "border-[var(--hairline)] hover:border-[var(--hairline-strong)]"
                            )}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold">
                                {f.name}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                                {formatBytes(f.size)}
                                {f.durationSec !== undefined
                                  ? ` · ${formatDuration(f.durationSec)}`
                                  : ""}
                                {f.width && f.height
                                  ? ` · ${f.width}×${f.height}`
                                  : ""}
                                {f.status === "validating"
                                  ? " · checking…"
                                  : f.status === "error"
                                    ? " · error"
                                    : " · ready"}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${f.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFile(f.id);
                              }}
                              className="rounded p-1 text-xs text-[var(--text-muted)] hover:text-alert"
                            >
                              ✕
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-subtle)] p-4 md:col-span-7">
                      <ErrorBoundary fallbackTitle="Preview error">
                        {selected && sec.kind === "audio" ? (
                          <AudioPreview file={selected} />
                        ) : selected && sec.kind === "image" ? (
                          <ImagePreview file={selected} />
                        ) : selected ? (
                          <VideoPreview file={selected} />
                        ) : null}
                      </ErrorBoundary>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );

          return (
            <section
              key={sec.kind}
              id={`section-${sec.kind}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const dropped = Array.from(e.dataTransfer.files);
                if (dropped.length > 0) void handleIncomingFiles(dropped, sec.kind);
              }}
              className={clsx(
                "overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)] shadow-[var(--shadow-sm)]",
                sec.layout !== "banner-top" && "grid grid-cols-1 lg:grid-cols-12"
              )}
            >
              {sec.layout === "media-right" ? (
                <>
                  {workspacePane}
                  {visualBanner}
                </>
              ) : (
                <>
                  {visualBanner}
                  {workspacePane}
                </>
              )}
            </section>
          );
        })}

        {/* Inline Report for Current Run (Full history lives on /jobs) */}
        {currentRunIds.length > 0 && (
          <section
            id="analysis-report"
            aria-label="Analysis report"
            className="space-y-4 rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-4">
              <div>
                <span className="eyebrow">Analysis Report</span>
                <h2 className="mt-1 font-display text-xl font-bold tracking-tight">
                  Current Run Results
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to="/jobs"
                  className="font-mono text-[11px] text-[var(--leaf)] hover:underline"
                >
                  Full history in Queue →
                </Link>
                <button
                  type="button"
                  onClick={() => setCurrentRunIds([])}
                  className="font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Dismiss
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {currentRunIds.map((jid) => {
                const job = jobs[jid];
                return job ? <LiveJobCard key={jid} job={job} /> : null;
              })}
            </div>
          </section>
        )}
      </div>

      {/* Floating Bottom Dock */}
      <div className="fixed bottom-5 left-1/2 z-30 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2">
        <div className="flex items-center justify-between gap-3 rounded-full border border-white/15 bg-[#0D1210]/95 px-5 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-3 font-mono text-[11px] text-white/80 tabular-nums">
            <span>{totalReady} ready</span>
            <span className="text-white/30">|</span>
            <span>{formatBytes(totalBytes)}</span>
          </div>

          <div className="flex items-center gap-2">
            {stagedList.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="rounded-full border border-white/25 px-3.5 py-1.5 text-xs text-white/85 hover:bg-white/10"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              disabled={totalReady === 0}
              onClick={analyseAll}
              className="rounded-full bg-[#24A17B] px-5 py-1.5 text-xs font-bold text-[#0D1210] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Analyse All ({totalReady}) →
            </button>
          </div>
        </div>
      </div>

      <AudioRecorderModal
        open={recorderOpen}
        onClose={() => setRecorderOpen(false)}
        onSave={(f) => void handleIncomingFiles([f], "audio")}
      />
    </div>
  );
}
