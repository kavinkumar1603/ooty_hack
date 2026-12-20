import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { cancelLocalUpload } from "@/api/uploadEngine";
import { useQueueStore, type QueueJob } from "@/store/queueStore";
import { DecisionBadge } from "@/components/ui/DecisionBadge";
import type { Stage } from "@/api/types";

const STAGE_COPY: Record<Stage, string> = {
  queued: "Waiting in the field queue…",
  extracting_audio: "Extracting sound from the video…",
  sampling_frames: "Choosing key frames…",
  preprocessing: "Normalising signal & lighting…",
  noise_gate: "Clearing the rain from the signal…",
  embedding: "Listening to acoustic & visual texture…",
  open_set: "Asking: have we heard this before?",
  fusion: "Weighing sound, sight, and context…",
  ecology: "Checking habitat plausibility…",
  explanation: "Writing field notes…",
  done: "Observation complete.",
  failed: "Analysis interrupted.",
  cancelled: "Cancelled by user.",
};

export function LiveJobCard({ job }: { job: QueueJob }) {
  const updateJob = useQueueStore((s) => s.updateJob);
  const isTerminal =
    job.stage === "done" ||
    job.stage === "failed" ||
    job.stage === "cancelled";

  const { data: status } = useQuery({
    queryKey: ["job-status", job.jobId],
    queryFn: () => apiClient.getJobStatus(job.jobId!),
    enabled: Boolean(job.jobId) && !isTerminal,
    refetchInterval: (q) => {
      const st = q.state.data?.stage;
      if (st === "done" || st === "failed" || st === "cancelled") return false;
      return 800;
    },
  });

  useEffect(() => {
    if (!status) return;
    updateJob(job.localId, {
      stage: status.stage,
      analysisProgress: status.progress,
      observationId: status.observationId ?? job.observationId,
      error: status.error,
      finishedAt:
        status.stage === "done" ||
        status.stage === "failed" ||
        status.stage === "cancelled"
          ? Date.now()
          : undefined,
    });
  }, [status, job.localId, job.observationId, updateJob]);

  const { data: observation } = useQuery({
    queryKey: ["observation", job.observationId],
    queryFn: () => apiClient.getObservation(job.observationId!),
    enabled: job.stage === "done" && Boolean(job.observationId),
  });

  useEffect(() => {
    if (observation) {
      updateJob(job.localId, {
        decision: observation.decision,
        confidence: observation.confidence,
      });
    }
  }, [observation, job.localId, updateJob]);

  const stageText =
    job.stage === "uploading"
      ? job.message ?? "Uploading…"
      : job.stage === "extracting"
        ? "Extracting media…"
        : job.stage === "paused_offline"
          ? "Paused (offline) — will resume automatically"
          : STAGE_COPY[job.stage];

  return (
    <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="kicker">{job.modalities.join(" · ")}</span>
          <h4 className="font-display text-base font-medium">{job.label}</h4>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            {job.fileNames.join(", ")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isTerminal && (
            <button
              type="button"
              onClick={() => cancelLocalUpload(job.localId)}
              className="rounded-full border border-[var(--hairline-strong)] px-3 py-1 text-xs hover:bg-[var(--surface)]"
            >
              Cancel
            </button>
          )}
          {observation && <DecisionBadge decision={observation.decision} />}
        </div>
      </div>

      {/* Thin progress rules */}
      <div className="mt-3 space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-secondary)]">
          <span>{stageText}</span>
          <span>
            {job.stage === "uploading"
              ? `${Math.round(job.uploadProgress * 100)}%`
              : `${Math.round(job.analysisProgress * 100)}%`}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={Math.round(
            (job.stage === "uploading"
              ? job.uploadProgress
              : job.analysisProgress) * 100
          )}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1 w-full overflow-hidden rounded-full bg-[var(--hairline)]"
        >
          <div
            className="h-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{
              width: `${Math.round(
                (job.stage === "uploading"
                  ? job.uploadProgress
                  : job.analysisProgress) * 100
              )}%`,
            }}
          />
        </div>
      </div>

      {job.error && (
        <div className="mt-3 rounded-lg border border-alert/40 bg-alert/10 p-2.5 text-xs text-alert">
          {job.error.message}
        </div>
      )}

      {observation && (
        <div className="mt-3 border-t border-[var(--hairline)] pt-3">
          <p className="text-xs leading-relaxed text-[var(--text-primary)]">
            {observation.explanation}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link
              to={`/case/${observation.id}`}
              className="rounded-full bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--surface)]"
            >
              Open the case →
            </Link>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([JSON.stringify(observation, null, 2)], {
                  type: "application/json",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${observation.id}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="rounded-full border border-[var(--hairline-strong)] px-3 py-1.5 text-xs hover:bg-[var(--surface)]"
            >
              Download report JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
