import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { APP_CONFIG, type MediaKind } from "@/config";
import { formatBytes } from "@/lib/format";
import {
  SoundIcon,
  SightIcon,
  MotionIcon,
} from "@/components/icons/FieldIcons";
import clsx from "clsx";

interface ArchDropWindowsProps {
  onFilesSelected: (files: File[], hintKind?: MediaKind) => void;
  onOpenRecorder: () => void;
  onLoadSample: (kind: MediaKind) => void;
  activeKind?: MediaKind;
}

const WINDOWS: {
  index: string;
  kind: MediaKind;
  badge: string;
  title: string;
  image: string;
  alt: string;
  formats: string;
  accept: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    index: "01",
    kind: "audio",
    badge: "SOUND",
    title: "Acoustic Recording",
    image: "/images/hero-acoustic.jpg",
    alt: "Misty shola rainforest canopy for acoustic survey",
    formats: "WAV · MP3 · FLAC · OGG · M4A",
    accept: "audio/*,.wav,.mp3,.flac,.ogg,.m4a,.aac,.webm",
    Icon: SoundIcon,
  },
  {
    index: "02",
    kind: "image",
    badge: "SIGHT",
    title: "Camera-Trap Frame",
    image: "/images/hero-sight.jpg",
    alt: "Sambar deer in a misty forest clearing",
    formats: "JPG · PNG · WEBP · HEIC",
    accept: "image/*,.jpg,.jpeg,.png,.webp,.heic",
    Icon: SightIcon,
  },
  {
    index: "03",
    kind: "video",
    badge: "MOTION",
    title: "Trail-Cam Video",
    image: "/images/hero-motion.jpg",
    alt: "Nilgiri Black-and-orange Flycatcher on a mossy branch",
    formats: "MP4 · MOV · WEBM · MKV",
    accept: "video/*,.mp4,.mov,.webm,.mkv",
    Icon: MotionIcon,
  },
];

export function ArchDropWindows({
  onFilesSelected,
  onOpenRecorder,
  onLoadSample,
  activeKind,
}: ArchDropWindowsProps) {
  const [dragOverKind, setDragOverKind] = useState<MediaKind | null>(null);
  const inputRefs = useRef<Record<MediaKind, HTMLInputElement | null>>({
    audio: null,
    image: null,
    video: null,
  });
  const captureRefs = useRef<Record<"image" | "video", HTMLInputElement | null>>({
    image: null,
    video: null,
  });

  const handleDrop = (e: React.DragEvent, kind: MediaKind) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverKind(null);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      onFilesSelected(files, kind);
    }
  };

  return (
    <section
      aria-label="Upload windows"
      className="grid grid-cols-1 gap-5 md:grid-cols-3"
    >
      {WINDOWS.map(
        ({ index, kind, badge, title, image, alt, formats, accept, Icon }) => {
          const isOver = dragOverKind === kind;
          const isFocused = activeKind === kind;
          const maxBytes = APP_CONFIG.limits[kind].maxBytes;

          return (
            <motion.div
              key={kind}
              whileHover={{ y: -4 }}
              animate={isOver ? { y: -6 } : { y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverKind(kind);
              }}
              onDragLeave={() => setDragOverKind(null)}
              onDrop={(e) => handleDrop(e, kind)}
              className={clsx(
                "group relative flex flex-col justify-between overflow-hidden rounded-[8px] border bg-[var(--surface-elevated)] shadow-[var(--shadow-sm)] transition-all",
                isOver || isFocused
                  ? "border-[var(--leaf)] shadow-[0_18px_36px_-14px_rgba(106,150,20,0.35)]"
                  : "border-[var(--hairline)] hover:border-[var(--leaf)]/60"
              )}
            >
              {/* Photographic Banner Header */}
              <div className="relative h-36 w-full overflow-hidden bg-[var(--olive-deep)]">
                <img
                  src={image}
                  alt={alt}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1B1E13]/75 via-[#1B1E13]/20 to-transparent"
                />
                <div className="absolute left-4 top-4 flex items-center gap-2 rounded-[4px] bg-[var(--leaf)] px-2.5 py-1 font-display text-[11px] font-bold tracking-[0.12em] text-white shadow">
                  <span>{index}</span>
                  <span>{badge}</span>
                </div>
                <span className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm">
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <button
                  type="button"
                  onClick={() => inputRefs.current[kind]?.click()}
                  className="block w-full text-left focus:outline-none"
                >
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[var(--text-primary)]">
                    {title}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                    {formats} · max {formatBytes(maxBytes)}
                  </p>
                </button>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-4">
                  <button
                    type="button"
                    onClick={() => inputRefs.current[kind]?.click()}
                    className="rounded-[4px] bg-[var(--olive)] px-4 py-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[var(--olive-deep)]"
                  >
                    Browse ▸
                  </button>

                  {kind === "audio" ? (
                    <button
                      type="button"
                      onClick={onOpenRecorder}
                      className="rounded-[4px] border border-[var(--hairline-strong)] px-3.5 py-1.5 font-sans text-[11px] font-semibold uppercase tracking-[0.08em] hover:bg-[var(--surface-muted)]"
                    >
                      Record
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => captureRefs.current[kind]?.click()}
                      className="rounded-[4px] border border-[var(--hairline-strong)] px-3.5 py-1.5 font-sans text-[11px] font-semibold uppercase tracking-[0.08em] hover:bg-[var(--surface-muted)]"
                    >
                      Capture
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onLoadSample(kind)}
                    className="ml-auto font-sans text-[11px] font-semibold text-[var(--leaf)] underline underline-offset-4 hover:opacity-80"
                  >
                    Use sample
                  </button>
                </div>
              </div>

              <input
                ref={(el) => {
                  inputRefs.current[kind] = el;
                }}
                type="file"
                multiple
                accept={accept}
                className="hidden"
                aria-label={`Browse ${kind} files`}
                onChange={(e) => {
                  const list = Array.from(e.target.files ?? []);
                  if (list.length > 0) onFilesSelected(list, kind);
                  e.target.value = "";
                }}
              />

              {kind !== "audio" && (
                <input
                  ref={(el) => {
                    captureRefs.current[kind] = el;
                  }}
                  type="file"
                  accept={kind === "image" ? "image/*" : "video/*"}
                  capture="environment"
                  className="hidden"
                  aria-label={`Capture ${kind}`}
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? []);
                    if (list.length > 0) onFilesSelected(list, kind);
                    e.target.value = "";
                  }}
                />
              )}
            </motion.div>
          );
        }
      )}
    </section>
  );
}
