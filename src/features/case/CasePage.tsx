import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { DecisionBadge } from "@/components/ui/DecisionBadge";
import { DecisionMark } from "@/components/icons/FieldIcons";
import { formatDuration } from "@/lib/format";

export function CasePage() {
  const { id } = useParams<{ id: string }>();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [showOverlay, setShowOverlay] = useState(true);

  const { data: obs, isLoading, error } = useQuery({
    queryKey: ["observation", id],
    queryFn: () => apiClient.getObservation(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center font-mono text-xs text-[var(--text-secondary)]">
        Loading observation case…
      </div>
    );
  }

  if (error || !obs) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center">
        <p className="font-display text-lg">Observation not found</p>
        <Link to="/" className="mt-3 inline-block font-mono text-xs underline">
          ← Back to Upload Studio
        </Link>
      </div>
    );
  }

  const jumpToNextNovel = () => {
    const segs = obs.video?.segments ?? [];
    const next = segs.find(
      (s) => s.decision === "NOVEL_CANDIDATE" && s.start > currentTime + 0.1
    );
    if (next && videoRef.current) {
      videoRef.current.currentTime = next.start;
    }
  };

  const activeBoxes =
    obs.video?.segments
      .filter((s) => currentTime >= s.start && currentTime <= s.end)
      .flatMap((s) => s.boxes ?? []) ?? [];

  return (
    <div>
      {/* Editorial Olive Header */}
      <section className="bg-[var(--surface-olive)] px-5 py-12 text-white sm:px-8 sm:py-16">
        <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-6">
          <div>
            <Link
              to="/jobs"
              className="text-xs text-[var(--sand)] hover:underline"
            >
              ← Back to Queue
            </Link>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <DecisionBadge decision={obs.decision} />
              <span className="font-mono text-xs text-white/80">
                Confidence {Math.round(obs.confidence * 100)}%
              </span>
            </div>
            <h1 className="mt-3 font-display text-4xl font-normal tracking-tight sm:text-5xl">
              {obs.decision === "NOVEL_CANDIDATE"
                ? "Not in the book yet."
                : obs.decision === "KNOWN_SPECIES" && obs.topPrediction
                  ? obs.topPrediction.species
                  : obs.decision === "NOISE"
                    ? "Abiotic / Background Noise"
                    : "Ambiguous Signal"}
            </h1>
            {obs.decision === "KNOWN_SPECIES" && obs.topPrediction && (
              <p className="mt-1 font-display text-lg italic text-white/80">
                {obs.topPrediction.scientificName}
              </p>
            )}
          </div>

          <div className="text-left font-mono text-xs text-white/75 sm:text-right">
            <p>{obs.metadata?.siteId ?? "Unspecified site"}</p>
            <p className="mt-1">{new Date(obs.createdAt).toLocaleString()}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8">

      {/* Video Detection Timeline Panel */}
      {obs.video && (
        <section className="space-y-3 rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="kicker">Video Detection Timeline</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOverlay((v) => !v)}
                className="rounded-full border border-[var(--hairline-strong)] px-3 py-1 font-mono text-[10px] uppercase"
              >
                {showOverlay ? "Hide boxes" : "Show boxes"}
              </button>
              <button
                type="button"
                onClick={jumpToNextNovel}
                className="rounded-full border border-eyeshine/60 bg-eyeshine/15 px-3 py-1 font-mono text-[10px] uppercase"
              >
                Next novel (N)
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl bg-black">
            <video
              ref={videoRef}
              controls
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onKeyDown={(e) => {
                if (e.key.toLowerCase() === "n") jumpToNextNovel();
              }}
              className="w-full max-h-80"
            />
            {showOverlay &&
              activeBoxes.map((b, i) => (
                <div
                  key={i}
                  style={{
                    left: `${b.x * 100}%`,
                    top: `${b.y * 100}%`,
                    width: `${b.w * 100}%`,
                    height: `${b.h * 100}%`,
                  }}
                  className="pointer-events-none absolute border-2 border-eyeshine bg-eyeshine/10"
                >
                  <span className="bg-eyeshine px-1.5 py-0.5 font-mono text-[10px] font-medium text-black">
                    {b.label} ({Math.round(b.confidence * 100)}%)
                  </span>
                </div>
              ))}
          </div>

          {/* Horizontal segment track */}
          <div className="relative flex h-9 w-full overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--surface)]">
            {obs.video.segments.map((seg, idx) => {
              const widthPct =
                ((seg.end - seg.start) / Math.max(0.1, obs.video!.durationSec)) *
                100;
              return (
                <button
                  key={idx}
                  type="button"
                  title={`${seg.decision} (${formatDuration(seg.start)}–${formatDuration(seg.end)})`}
                  onClick={() => {
                    if (videoRef.current) videoRef.current.currentTime = seg.start;
                    setCurrentTime(seg.start);
                  }}
                  style={{ width: `${widthPct}%` }}
                  className="flex items-center justify-center border-r border-[var(--hairline)] last:border-r-0 hover:bg-[var(--surface-elevated)]"
                >
                  <DecisionMark decision={seg.decision} className="h-4 w-4" />
                </button>
              );
            })}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-eyeshine"
              style={{
                left: `${Math.min(100, (currentTime / Math.max(0.1, obs.video.durationSec)) * 100)}%`,
              }}
            />
          </div>
        </section>
      )}

      {/* Reasoning & Novelty */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-[var(--hairline)] p-5">
          <span className="kicker">Explanation</span>
          <p className="text-sm leading-relaxed">{obs.explanation}</p>

          {obs.nearestKnown && (
            <div className="mt-3 rounded-xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/60 p-3">
              <span className="kicker text-[10px]">
                CONTEXT ONLY, NOT THE ANSWER
              </span>
              <p className="mt-1 text-xs">
                Nearest known cluster: <strong>{obs.nearestKnown.species}</strong>{" "}
                ({obs.nearestKnown.distance.toFixed(2)}σ away)
              </p>
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-[var(--hairline)] p-5">
          <span className="kicker">Fusion &amp; Novelty</span>
          {obs.novelty && (
            <div>
              <div className="flex justify-between font-mono text-xs">
                <span>Distance: {obs.novelty.sigmaDistance}σ</span>
                <span>Threshold: {obs.novelty.threshold}σ</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                <div
                  className="h-full bg-eyeshine"
                  style={{
                    width: `${Math.min(100, (obs.novelty.sigmaDistance / 5) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {obs.fusion && (
            <div className="grid grid-cols-3 gap-2 pt-2 font-mono text-[11px]">
              <div className="rounded-lg border border-[var(--hairline)] p-2">
                <span className="block text-[10px] text-[var(--text-secondary)]">
                  Audio
                </span>
                {Math.round(obs.fusion.audioWeight * 100)}%
              </div>
              <div className="rounded-lg border border-[var(--hairline)] p-2">
                <span className="block text-[10px] text-[var(--text-secondary)]">
                  Image
                </span>
                {Math.round(obs.fusion.imageWeight * 100)}%
              </div>
              <div className="rounded-lg border border-[var(--hairline)] p-2">
                <span className="block text-[10px] text-[var(--text-secondary)]">
                  Ecology
                </span>
                {Math.round(obs.fusion.ecologyWeight * 100)}%
              </div>
            </div>
          )}
        </section>
      </div>
      </div>
    </div>
  );
}
