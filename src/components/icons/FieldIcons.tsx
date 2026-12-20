import type { Decision } from "@/api/types";

export function SoundIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="10" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M12 17v4" />
      <path d="M8 21h8" />
    </svg>
  );
}

export function SightIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" />
      <circle cx="12" cy="12.5" r="3.2" />
    </svg>
  );
}

export function MotionIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="5" width="14" height="14" rx="2.5" />
      <path d="m17 10 4-2.5v9L17 14" />
      <path d="M7.5 10.5c.8-.8 2-.8 2.8 0" />
      <circle cx="10" cy="14" r="1.5" />
    </svg>
  );
}

export function DecisionMark({
  decision,
  className = "w-5 h-5",
}: {
  decision: Decision;
  className?: string;
}) {
  if (decision === "KNOWN_SPECIES") {
    return (
      <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
        <circle cx="10" cy="10" r="6" fill="var(--fern)" />
      </svg>
    );
  }
  if (decision === "NOVEL_CANDIDATE") {
    return (
      <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
        <g className="animate-eyeshine">
          <ellipse cx="7" cy="8" rx="3" ry="2.2" fill="var(--eyeshine)" />
          <ellipse cx="17" cy="8" rx="3" ry="2.2" fill="var(--eyeshine)" />
        </g>
      </svg>
    );
  }
  if (decision === "NOISE") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        className={className}
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="6" />
        <path d="M5.5 14.5 14.5 5.5" />
      </svg>
    );
  }
  // AMBIGUOUS
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeDasharray="3 2.5"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 4a6 6 0 1 1-6 6" />
    </svg>
  );
}
