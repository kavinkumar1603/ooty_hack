import type { Decision } from "@/api/types";
import { DecisionMark } from "@/components/icons/FieldIcons";
import clsx from "clsx";

const LABELS: Record<Decision, string> = {
  KNOWN_SPECIES: "Known species",
  NOVEL_CANDIDATE: "Novel candidate",
  NOISE: "Noise",
  AMBIGUOUS: "Ambiguous",
};

export function DecisionBadge({
  decision,
  className,
}: {
  decision: Decision;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
        decision === "KNOWN_SPECIES" &&
          "border-fern/40 bg-fern/10 text-fern",
        decision === "NOVEL_CANDIDATE" &&
          "border-eyeshine/60 bg-eyeshine/15 text-[var(--text-primary)] shadow-[0_0_16px_var(--glow-novel)]",
        decision === "NOISE" &&
          "border-[var(--hairline-strong)] bg-transparent text-[var(--text-secondary)]",
        decision === "AMBIGUOUS" &&
          "border-amber-600/40 bg-amber-500/10 text-[var(--text-primary)]",
        className
      )}
    >
      <DecisionMark decision={decision} className="h-3.5 w-4" />
      <span>{LABELS[decision]}</span>
    </span>
  );
}
