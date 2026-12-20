import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  SoundIcon,
  SightIcon,
  MotionIcon,
  DecisionMark,
} from "@/components/icons/FieldIcons";
import { EXPO_EASE, Reveal } from "@/components/ui/MotionPrimitives";
import { useQueueStore } from "@/store/queueStore";
import { usePrefsStore } from "@/store/prefsStore";

export function HomePage() {
  const jobCount = useQueueStore((s) => s.order.length);
  const useMock = usePrefsStore((s) => s.useMock);

  return (
    <div>
      {/* 1. MODERN OBSIDIAN BENTO EDITORIAL HERO */}
      <section className="relative overflow-hidden bg-[#0E110C] px-5 pb-20 pt-14 text-white sm:px-8 sm:pb-28 sm:pt-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(184,201,126,0.14)_0%,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-0 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(106,150,20,0.14)_0%,transparent_70%)]"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EXPO_EASE }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B8C97E]" />
              <span className="font-mono text-[11px] tracking-wide text-white/80">
                Nilgiri Biosphere · Open-Set Wildlife AI
              </span>
            </div>

            <h1 className="mt-6 font-display text-[clamp(2.6rem,5.2vw,4.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-white">
              Discover the wild{" "}
              <span className="block text-[#B8C97E]">beyond the known.</span>
            </h1>

            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-white/70 sm:text-base">
              CanopyScope is a multimodal biodiversity AI platform for
              bioacoustics, camera-trap frames, and trail video. Validate files
              locally, fuse evidence across modalities, and flag unfamiliar
              species without forcing a label.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link
                to="/analyze"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#B8C97E] px-7 py-3.5 font-sans text-sm font-semibold text-[#141710] transition-all hover:bg-[#c5d68d] active:scale-[0.98]"
              >
                <span>Go to Analysis Studio</span>
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5"
                >
                  →
                </span>
              </Link>

              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-6 py-3.5 font-sans text-sm font-medium text-white/90 transition-colors hover:border-white/40 hover:bg-white/[0.08]"
              >
                View Queue ({jobCount})
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 font-mono text-[11px] text-white/55 tabular-nums">
              <span>24 Nilgiri Species</span>
              <span className="text-white/20">·</span>
              <span>2.4σ Novelty Gate</span>
              <span className="text-white/20">·</span>
              <span>{useMock ? "Offline Demo Mode" : "Live API"}</span>
            </div>
          </motion.div>

          {/* Right: Asymmetric Bento Wildlife Photo Mosaic */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.1, ease: EXPO_EASE }}
            className="grid grid-cols-2 grid-rows-2 gap-3.5 sm:gap-4 lg:col-span-6 lg:h-[490px]"
          >
            <Link
              to="/analyze"
              className="group relative row-span-2 min-h-[260px] overflow-hidden rounded-2xl border border-white/10"
            >
              <img
                src="/images/hero-sight.jpg"
                alt="Sambar deer standing in a misty olive-green forest clearing"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E110C]/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] text-[#B8C97E] backdrop-blur-md">
                  <SightIcon className="h-3 w-3" />
                  02 · SIGHT
                </span>
                <p className="mt-1.5 font-display text-base font-semibold text-white">
                  Camera-Trap Frames
                </p>
              </div>
            </Link>

            <Link
              to="/analyze"
              className="group relative min-h-[160px] overflow-hidden rounded-2xl border border-white/10"
            >
              <img
                src="/images/hero-acoustic.jpg"
                alt="Misty Nilgiri shola rainforest canopy at dawn"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E110C]/85 via-transparent to-transparent" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] text-[#B8C97E] backdrop-blur-md">
                  <SoundIcon className="h-3 w-3" />
                  01 · SOUND
                </span>
                <p className="mt-1 font-display text-sm font-semibold text-white">
                  Bioacoustics
                </p>
              </div>
            </Link>

            <Link
              to="/analyze"
              className="group relative min-h-[160px] overflow-hidden rounded-2xl border border-white/10"
            >
              <img
                src="/images/hero-motion.jpg"
                alt="Nilgiri Black-and-orange Flycatcher perched on a mossy branch"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E110C]/85 via-transparent to-transparent" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] text-[#B8C97E] backdrop-blur-md">
                  <MotionIcon className="h-3 w-3" />
                  03 · MOTION
                </span>
                <p className="mt-1 font-display text-sm font-semibold text-white">
                  Trail Video
                </p>
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 2. THREE MODALITIES OVERVIEW */}
      <section className="bg-[var(--surface)] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="eyebrow">Multimodal Platform</span>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Built for field sound, sight, and motion
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Every file is inspected locally in Web Workers before a single
                byte leaves your device.
              </p>
            </div>
            <Link
              to="/analyze"
              className="rounded-full bg-[var(--olive)] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--olive-deep)]"
            >
              Launch Analysis →
            </Link>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                index: "01",
                title: "Bioacoustics",
                image: "/images/hero-acoustic.jpg",
                desc: "Decoded waveforms, mel spectrograms (STFT), RMS loudness, clipping hints, and in-browser microphone recording.",
                Icon: SoundIcon,
              },
              {
                index: "02",
                title: "Camera-Trap Sight",
                image: "/images/hero-sight.jpg",
                desc: "Zoomable image viewer, Laplacian blur & exposure scoring, IR night detection, and client-side EXIF GPS stripping.",
                Icon: SightIcon,
              },
              {
                index: "03",
                title: "Motion & Video",
                image: "/images/hero-motion.jpg",
                desc: "Extracted keyframe strip, audio-track detection, and synced detection timelines with bounding-box overlays.",
                Icon: MotionIcon,
              },
            ].map((m) => (
              <Reveal
                key={m.index}
                className="group overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]"
              >
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={m.image}
                    alt={m.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-black/50 px-3 py-1 font-mono text-[10px] text-[#B8C97E] backdrop-blur-sm">
                    {m.index}
                  </span>
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 text-[var(--leaf)]">
                    <m.Icon className="h-4 w-4" />
                    <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {m.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {m.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FOUR OPEN-SET VERDICTS */}
      <section className="border-y border-[var(--hairline)] bg-[var(--surface-elevated)] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">Open-Set Classification</span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Four honest verdicts — never forced
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              When a wildlife signal falls outside known species clusters,
              CanopyScope flags it as a novel candidate rather than guessing.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                decision: "KNOWN_SPECIES" as const,
                title: "Known species",
                desc: "High-confidence match inside calibrated Nilgiri species clusters and expected habitat.",
              },
              {
                decision: "NOVEL_CANDIDATE" as const,
                title: "Novel candidate",
                desc: "Outside the 2.4σ novelty boundary. Flagged for specialist review, never forced.",
              },
              {
                decision: "NOISE" as const,
                title: "Noise",
                desc: "Abiotic rain, wind, or sensor interference below the biological signal gate.",
              },
              {
                decision: "AMBIGUOUS" as const,
                title: "Ambiguous",
                desc: "Overlapping calls or low SNR preventing a confident single assignment.",
              },
            ].map((v) => (
              <div
                key={v.decision}
                className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-subtle)] p-5"
              >
                <div className="flex items-center gap-2.5">
                  <DecisionMark decision={v.decision} className="h-4 w-5" />
                  <h3 className="font-display text-sm font-bold">{v.title}</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {v.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. 3-STEP PIPELINE + CTA */}
      <section className="bg-[var(--surface)] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Local Validation",
                desc: "Magic-byte sniffing, SHA-256 duplicate checks, duration limits, blur & silence hints in Web Workers.",
              },
              {
                step: "02",
                title: "Pair & Enrich",
                desc: "Auto-group nearby field events, attach site/habitat metadata, and strip EXIF GPS location locally.",
              },
              {
                step: "03",
                title: "Open-Set Fusion",
                desc: "Combine sound, sight, motion, and ecology against the 2.4σ novelty gate with synced video timelines.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-elevated)] p-6"
              >
                <span className="font-mono text-xs font-semibold text-[var(--leaf)]">
                  {item.step}
                </span>
                <h3 className="mt-2 font-display text-lg font-bold">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-2xl bg-[#141710] px-8 py-12 text-center text-white sm:flex-row sm:text-left">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to analyse field observations?
              </h3>
              <p className="mt-1.5 text-sm text-white/70">
                Upload audio, images, or video — or test instantly with built-in
                Nilgiri sample files.
              </p>
            </div>
            <Link
              to="/analyze"
              className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#B8C97E] px-7 py-3.5 text-sm font-semibold text-[#141710] transition-colors hover:bg-[#c5d68d]"
            >
              <span>Start Analysis</span>
              <span className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
