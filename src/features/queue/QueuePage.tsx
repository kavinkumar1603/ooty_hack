import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useQueueStore } from "@/store/queueStore";
import { cancelLocalUpload } from "@/api/uploadEngine";
import { DecisionBadge } from "@/components/ui/DecisionBadge";
import { Button } from "@/components/ui/Button";
import { EXPO_EASE } from "@/components/ui/MotionPrimitives";
import clsx from "clsx";

export function QueuePage() {
  const { jobs, order, clearFinished } = useQueueStore();
  const [filter, setFilter] = useState<"all" | "active" | "done" | "failed">(
    "all"
  );

  const allJobs = order
    .map((id) => jobs[id])
    .filter((j): j is NonNullable<typeof j> => Boolean(j));

  const activeCount = allJobs.filter(
    (j) =>
      j.stage !== "done" && j.stage !== "failed" && j.stage !== "cancelled"
  ).length;
  const doneCount = allJobs.filter((j) => j.stage === "done").length;
  const novelCount = allJobs.filter(
    (j) => j.decision === "NOVEL_CANDIDATE"
  ).length;

  const filtered = allJobs.filter((j) => {
    if (filter === "active") {
      return (
        j.stage !== "done" && j.stage !== "failed" && j.stage !== "cancelled"
      );
    }
    if (filter === "done") return j.stage === "done";
    if (filter === "failed")
      return j.stage === "failed" || j.stage === "cancelled";
    return true;
  });

  const stats = [
    { label: "Total Records", value: allJobs.length, accent: false },
    { label: "Active Pipeline", value: activeCount, accent: false },
    { label: "Completed", value: doneCount, accent: false },
    { label: "Novel Candidates", value: novelCount, accent: true },
  ];

  return (
    <div className="pb-16">
      <section className="bg-[var(--surface-olive)] px-5 py-12 text-white sm:px-8 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <span className="eyebrow eyebrow-light">Session Queue</span>
          <h1 className="mt-3 font-display text-4xl font-normal tracking-[-0.02em] sm:text-5xl">
            Uploads &amp; <em className="italic">Analyses</em>
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-white/80">
            Track active field ingestions, inspect live pipeline stages, and
            open completed ecological case reports.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="border border-[var(--hairline)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)]"
            >
              <p className="kicker">{s.label}</p>
              <p
                className={clsx(
                  "mt-2 font-display text-3xl font-normal tabular-nums",
                  s.accent && s.value > 0
                    ? "text-[var(--eyeshine)]"
                    : "text-[var(--text-primary)]"
                )}
              >
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-4">
          <div className="flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface-elevated)] p-1">
            {(["all", "active", "done", "failed"] as const).map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={clsx(
                    "relative rounded-full px-4 py-1.5 text-xs capitalize transition-colors",
                    active
                      ? "text-[var(--surface)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="queue-filter-pill"
                      transition={{ duration: 0.3, ease: EXPO_EASE }}
                      className="absolute inset-0 rounded-full bg-[var(--accent-primary)]"
                    />
                  )}
                  <span className="relative z-10">{f}</span>
                </button>
              );
            })}
          </div>

          <Button variant="outline" size="sm" onClick={clearFinished}>
            Clear finished
          </Button>
        </div>

        {filtered.length === 0 ? (
          <div className="border border-dashed border-[var(--hairline-strong)] bg-[var(--surface-elevated)] p-14 text-center">
            <p className="font-display text-xl text-[var(--text-primary)]">
              No records match this filter
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Stage and analyse files in the Upload Studio to populate the
              queue.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--hairline)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--hairline)] bg-[var(--surface-subtle)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3.5">Observation</th>
                  <th className="px-5 py-3.5">Modalities</th>
                  <th className="px-5 py-3.5">Stage</th>
                  <th className="px-5 py-3.5">Verdict</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)]">
                {filtered.map((j) => {
                  const isDone = j.stage === "done";
                  const isTerminal =
                    isDone || j.stage === "failed" || j.stage === "cancelled";
                  return (
                    <tr
                      key={j.localId}
                      className="transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-[var(--text-primary)]">
                          {j.label}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {j.fileNames.join(", ")}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-mono text-[11px] text-[var(--text-secondary)]">
                        {j.modalities.join(" · ")}
                      </td>
                      <td className="px-5 py-4 font-mono text-[11px] capitalize text-[var(--text-secondary)]">
                        {j.stage.replace(/_/g, " ")}
                      </td>
                      <td className="px-5 py-4">
                        {j.decision ? (
                          <DecisionBadge decision={j.decision} />
                        ) : (
                          <span className="text-[var(--text-muted)]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isDone && j.observationId ? (
                          <Link
                            to={`/case/${j.observationId}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline-strong)] px-3.5 py-1 text-xs transition-colors hover:bg-[var(--surface-muted)]"
                          >
                            <span>Open case</span>
                            <span aria-hidden="true">→</span>
                          </Link>
                        ) : !isTerminal ? (
                          <button
                            type="button"
                            onClick={() => cancelLocalUpload(j.localId)}
                            className="font-mono text-xs text-alert hover:underline"
                          >
                            Cancel
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
