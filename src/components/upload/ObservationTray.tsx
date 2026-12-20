import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStudioStore, type StagedFile } from "@/store/studioStore";
import { formatBytes, formatDuration } from "@/lib/format";
import {
  SoundIcon,
  SightIcon,
  MotionIcon,
} from "@/components/icons/FieldIcons";
import clsx from "clsx";

function FileKindIcon({ kind }: { kind: StagedFile["kind"] }) {
  if (kind === "audio") return <SoundIcon className="h-4 w-4" />;
  if (kind === "image") return <SightIcon className="h-4 w-4" />;
  return <MotionIcon className="h-4 w-4" />;
}

export function ObservationTray() {
  const {
    files,
    observations,
    observationOrder,
    selectedFileId,
    selectFile,
    removeFile,
    acknowledgeWarning,
    confirmPair,
    moveFileToObservation,
  } = useStudioStore();

  const [expandedIssueId, setExpandedIssueId] = useState<string | null>(null);
  const [draggedFileId, setDraggedFileId] = useState<string | null>(null);

  if (observationOrder.length === 0) {
    return (
      <div className="border border-dashed border-[var(--hairline-strong)] bg-[var(--surface-elevated)]/60 p-10 text-center">
        <span className="eyebrow justify-center">Observation Tray</span>
        <p className="mt-3 font-display text-xl font-normal text-[var(--text-primary)]">
          No field files staged <em className="italic">yet</em>
        </p>
        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
          Drop files anywhere, paste with Ctrl/Cmd+V, or load a sample above.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="eyebrow">Observation Tray</span>
        <span className="text-[11px] text-[var(--text-secondary)]">
          Drag cards between observations to pair or split
        </span>
      </div>

      <div className="space-y-3" aria-live="polite">
        <AnimatePresence initial={false}>
          {observationOrder.map((obsId) => {
            const obs = observations[obsId];
            if (!obs) return null;
            const obsFiles = Object.values(files).filter(
              (f) => f.observationId === obsId
            );
            if (obsFiles.length === 0) return null;

            return (
              <motion.div
                key={obsId}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedFileId) {
                    moveFileToObservation(draggedFileId, obsId);
                    setDraggedFileId(null);
                  }
                }}
                className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/50 p-3.5"
              >
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium">
                      {obs.label}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      ({obsFiles.length}{" "}
                      {obsFiles.length === 1 ? "file" : "files"})
                    </span>
                  </div>

                  {obs.proposedPairReason && !obs.pairConfirmed && (
                    <div className="flex items-center gap-2 rounded-full border border-fern/40 bg-fern/10 px-2.5 py-0.5 text-xs">
                      <span className="text-[11px]">
                        Pair? {obs.proposedPairReason}
                      </span>
                      <button
                        type="button"
                        onClick={() => confirmPair(obsId, true)}
                        className="font-mono text-[11px] font-semibold text-fern hover:underline"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmPair(obsId, false)}
                        className="font-mono text-[11px] text-[var(--text-secondary)] hover:underline"
                      >
                        No
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {obsFiles.map((f) => {
                    const isSelected = f.id === selectedFileId;
                    const hasError = f.status === "error";
                    return (
                      <div
                        key={f.id}
                        draggable
                        onDragStart={() => setDraggedFileId(f.id)}
                        onClick={() => selectFile(f.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectFile(f.id);
                          } else if (e.key === "Delete") {
                            e.preventDefault();
                            removeFile(f.id);
                          }
                        }}
                        tabIndex={0}
                        role="button"
                        aria-pressed={isSelected}
                        className={clsx(
                          "group relative cursor-pointer rounded-xl border p-3 text-left transition-all",
                          isSelected
                            ? "border-[var(--accent-primary)] bg-[var(--surface)] shadow-sm"
                            : "border-[var(--hairline)] bg-[var(--surface)]/70 hover:border-[var(--hairline-strong)]",
                          hasError && "border-alert/60"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="text-[var(--accent-primary)]">
                              <FileKindIcon kind={f.kind} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium">
                                {f.name}
                              </p>
                              <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                                {formatBytes(f.size)}
                                {f.durationSec !== undefined
                                  ? ` · ${formatDuration(f.durationSec)}`
                                  : ""}
                                {f.width && f.height
                                  ? ` · ${f.width}×${f.height}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`Remove ${f.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile(f.id);
                            }}
                            className="rounded p-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-alert"
                          >
                            ✕
                          </button>
                        </div>

                        {f.status === "validating" && (
                          <p className="mt-2 font-mono text-[10px] text-[var(--text-secondary)]">
                            Checking file…
                          </p>
                        )}

                        {f.issues.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {f.issues.map((iss) => (
                              <div
                                key={iss.id}
                                className={clsx(
                                  "rounded border px-2 py-1 text-[11px]",
                                  iss.severity === "error"
                                    ? "border-alert/40 bg-alert/10 text-alert"
                                    : iss.severity === "warning"
                                      ? "border-eyeshine/40 bg-eyeshine/10"
                                      : "border-[var(--hairline)] bg-[var(--surface-elevated)]"
                                )}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="leading-tight">
                                    {iss.message}
                                  </span>
                                  {iss.severity === "warning" &&
                                    !iss.acknowledged && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          acknowledgeWarning(f.id, iss.id);
                                        }}
                                        className="shrink-0 rounded border border-[var(--hairline-strong)] px-1.5 py-0.5 font-mono text-[9px] uppercase"
                                      >
                                        OK
                                      </button>
                                    )}
                                </div>
                                {iss.howToFix && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setExpandedIssueId(
                                        expandedIssueId === iss.id
                                          ? null
                                          : iss.id
                                      );
                                    }}
                                    className="mt-0.5 font-mono text-[10px] underline"
                                  >
                                    {expandedIssueId === iss.id
                                      ? iss.howToFix
                                      : "How to fix"}
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
