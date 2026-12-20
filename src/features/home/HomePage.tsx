import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  AudioWaveform,
  Camera,
  Video,
  ShieldCheck,
  Sparkles,
  Radar,
  Layers,
  MapPin,
  Cpu,
  History,
  CheckCircle2,
  VolumeX,
  HelpCircle,
  Trees,
  Compass,
  Activity,
  ChevronDown,
} from "lucide-react";
import { EXPO_EASE, Reveal } from "@/components/ui/MotionPrimitives";
import { useQueueStore } from "@/store/queueStore";
import { usePrefsStore } from "@/store/prefsStore";
import clsx from "clsx";

const HERO_SCENES = [
  {
    id: "audio" as const,
    index: "01",
    label: "SOUND",
    title: "Bioacoustics",
    src: "/images/hero-acoustic.jpg",
    alt: "Misty Nilgiri shola rainforest canopy at dawn",
    href: "/analyze#section-audio",
    Icon: AudioWaveform,
  },
  {
    id: "image" as const,
    index: "02",
    label: "SIGHT",
    title: "Camera-Trap Sight",
    src: "/images/hero-sight.jpg",
    alt: "Sambar deer standing in a misty olive-green forest clearing",
    href: "/analyze#section-image",
    Icon: Camera,
  },
  {
    id: "video" as const,
    index: "03",
    label: "MOTION",
    title: "Trail Video",
    src: "/images/hero-motion.jpg",
    alt: "Nilgiri Black-and-orange Flycatcher perched on a mossy branch",
    href: "/analyze#section-video",
    Icon: Video,
  },
];

const SPECIES_CARDS = [
  {
    common: "Nilgiri Tahr",
    scientific: "Nilgiritragus hylocrius",
    habitat: "Grassland",
    modality: "Sight · Video",
    src: "/images/species-tahr.jpg",
    alt: "Nilgiri Tahr standing on a rocky cliff ledge at golden dawn",
  },
  {
    common: "Indian Leopard",
    scientific: "Panthera pardus fusca",
    habitat: "Scrub",
    modality: "Sight · Motion",
    src: "/images/species-leopard.jpg",
    alt: "Indian leopard resting on a mossy forest branch",
  },
  {
    common: "Sambar Deer",
    scientific: "Rusa unicolor",
    habitat: "Shola Forest",
    modality: "Sight · Audio",
    src: "/images/hero-sight.jpg",
    alt: "Sambar deer in a misty shola forest clearing",
  },
  {
    common: "Black-and-orange Flycatcher",
    scientific: "Ficedula nigrorufa",
    habitat: "Shola Forest",
    modality: "Audio · Video",
    src: "/images/hero-motion.jpg",
    alt: "Nilgiri Black-and-orange Flycatcher perched on a mossy branch",
  },
];

const FAQ_ITEMS = [
  {
    q: "How does open-set novelty detection avoid false labels?",
    a: "Instead of forcing every recording or frame into the closest known class, Zyrex AI measures distance in embedding space against calibrated species clusters. Signals beyond the 2.4σ boundary are flagged as Novel Candidates for specialist review.",
  },
  {
    q: "Does anything leave my browser before I click Analyse?",
    a: "No. Magic-byte sniffing, SHA-256 duplicate hashing, STFT spectrograms, blur/exposure scoring, and EXIF GPS stripping all run locally in your browser using Web Workers.",
  },
  {
    q: "Can I analyse audio, images, and video independently?",
    a: "Yes. On the Analysis Studio (/analyze), each modality has its own dedicated section, dropzone, inline preview, and Analyse button — or you can analyse all staged files at once.",
  },
  {
    q: "How do I connect Zyrex AI to the real backend API?",
    a: "Set VITE_USE_MOCK=false and VITE_API_BASE_URL in your environment, or toggle Mock backend mode off directly in Settings (/settings).",
  },
];

function ParallaxBanner() {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.14, 1.06, 1.12]);

  return (
    <section
      ref={ref}
      className="relative h-[420px] w-full overflow-hidden bg-[#0D1210] sm:h-[500px]"
    >
      <motion.img
        src="/images/habitat-grassland.jpg"
        alt="Mukurthi high-altitude rolling grasslands in the Nilgiri hills at golden hour"
        style={{ y, scale }}
        className="absolute inset-0 h-[128%] w-full object-cover will-change-transform"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0E0D]/88 via-[#0A0E0D]/40 to-[#0A0E0D]/55" />

      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-between px-5 py-12 text-white sm:px-8 sm:py-16">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-black/30 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#24A17B] backdrop-blur-md">
          <MapPin className="h-3.5 w-3.5" />
          Nilgiri Biosphere Field Network
        </span>

        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            Every ecosystem carries signals we haven&apos;t named yet.
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
            From misty shola canopies to Mukurthi&apos;s high-altitude
            grasslands, Zyrex AI measures novelty instead of guessing.
          </p>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const jobCount = useQueueStore((s) => s.order.length);
  const useMock = usePrefsStore((s) => s.useMock);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [habitatFilter, setHabitatFilter] = useState<string>("All");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const scene = HERO_SCENES[sceneIdx] ?? HERO_SCENES[0]!;

  // Smooth global reading progress bar
  const { scrollYProgress: pageProgress } = useScroll();
  const smoothProgress = useSpring(pageProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  // Hero scroll parallax
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], ["0%", "18%"]);
  const heroTextY = useTransform(heroScroll, [0, 1], ["0%", "-10%"]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.35]);

  const filteredSpecies =
    habitatFilter === "All"
      ? SPECIES_CARDS
      : SPECIES_CARDS.filter((s) => s.habitat === habitatFilter);

  return (
    <div>
      {/* Thin animated reading progress hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="fixed left-0 right-0 top-0 z-50 h-[2px] origin-left bg-[#24A17B]"
      />

      {/* 1. FULL-SCREEN PARALLAX FIELD-GLASS HERO */}
      <section
        ref={heroRef}
        className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#0A0E0D] px-5 pb-9 pt-20 text-white sm:px-10 sm:pb-12"
      >
        <motion.div
          style={{ y: heroBgY }}
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={scene.src}
              src={scene.src}
              alt={scene.alt}
              initial={{ opacity: 0.25, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1.03 }}
              exit={{ opacity: 0.2 }}
              transition={{ duration: 0.9, ease: EXPO_EASE }}
              className="h-full w-full object-cover blur-[2.5px]"
            />
          </AnimatePresence>
        </motion.div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080C0B]/80 via-[#0B1713]/38 to-[#080C0B]/94"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(36,161,123,0.22)_0%,transparent_70%)]"
        />

        <div className="h-2" aria-hidden="true" />

        <motion.div
          style={{ y: heroTextY, opacity: heroOpacity }}
          className="relative z-10 mx-auto my-auto flex w-full max-w-7xl flex-col items-start py-12"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EXPO_EASE }}
            className="max-w-xl"
          >
            <p className="font-script-brush text-4xl leading-none text-[#24A17B] sm:text-6xl">
              Beyond the known
            </p>
            <h1 className="mt-1 font-display text-[clamp(3.6rem,9.5vw,8.2rem)] font-extrabold leading-[0.88] tracking-[-0.045em] text-white">
              Zyrex AI<span className="text-[#24A17B]">.</span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/85 sm:text-[15px]">
              Open-set biodiversity intelligence for field audio, camera-trap
              images, and trail video — calm, local-first, and never forced.
            </p>

            <div className="mt-8 inline-flex flex-wrap items-center gap-3 rounded-full border border-white/15 bg-black/35 p-1.5 backdrop-blur-md">
              <Link
                to="/analyze"
                className="group inline-flex items-center gap-2 rounded-full bg-[#146B51] px-6 py-2.5 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#F4F2E8] shadow-[0_0_24px_rgba(20,107,81,0.5)] transition-all hover:bg-[#1E8768]"
              >
                <span>Start Analysis</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-white/85 transition-colors hover:bg-white/10 hover:text-white"
              >
                <History className="h-3.5 w-3.5 text-[#24A17B]" />
                <span>History</span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-[#24A17B] tabular-nums">
                  {jobCount}
                </span>
              </Link>
            </div>
          </motion.div>
        </motion.div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 border-t border-white/15 pt-5 md:flex-row md:items-end">
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 md:max-w-3xl">
            {HERO_SCENES.map((item, idx) => {
              const active = idx === sceneIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSceneIdx(idx)}
                  onClick={() => setSceneIdx(idx)}
                  className={`group flex items-center gap-3 rounded-xl border p-2.5 text-left backdrop-blur-md transition-all ${
                    active
                      ? "border-[#24A17B] bg-white/[0.14]"
                      : "border-white/15 bg-black/30 opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={item.src}
                    alt={item.title}
                    className="h-12 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-[#24A17B]">
                      <item.Icon className="h-3 w-3" />
                      {item.index} · {item.label}
                    </span>
                    <p className="truncate font-display text-xs font-semibold text-white">
                      {item.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/60">
            <span>24 Species</span>
            <span>·</span>
            <span>{useMock ? "Demo Data" : "Live API"}</span>
          </div>
        </div>
      </section>

      {/* 2. FIELD METRICS STRIP */}
      <section className="border-b border-[var(--hairline)] bg-[var(--surface-elevated)] px-5 py-12 sm:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 md:grid-cols-4">
          {[
            { value: "24", label: "Nilgiri Species", Icon: Trees },
            { value: "06", label: "Field Habitats", Icon: Compass },
            { value: "03", label: "Signal Modalities", Icon: Layers },
            { value: "2.4σ", label: "Novelty Boundary", Icon: Activity },
          ].map((stat, i) => (
            <Reveal
              key={stat.label}
              delay={i * 0.06}
              className="flex items-center gap-4 rounded-xl border border-[var(--hairline)] bg-[var(--surface-subtle)] p-5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--leaf)]/12 text-[var(--leaf)]">
                <stat.Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-2xl font-bold tabular-nums sm:text-3xl">
                  {stat.value}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {stat.label}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. THREE MODALITIES SHOWCASE */}
      <section className="bg-[var(--surface)] px-5 py-20 sm:px-8 sm:py-24">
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
              className="group inline-flex items-center gap-2 rounded-full bg-[var(--olive)] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--olive-deep)]"
            >
              <span>Launch Analysis</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                index: "01",
                title: "Bioacoustics",
                image: "/images/hero-acoustic.jpg",
                href: "/analyze#section-audio",
                desc: "Decoded waveforms, mel spectrograms (STFT), RMS loudness, clipping hints, and in-browser microphone recording.",
                Icon: AudioWaveform,
              },
              {
                index: "02",
                title: "Camera-Trap Sight",
                image: "/images/hero-sight.jpg",
                href: "/analyze#section-image",
                desc: "Zoomable image viewer, Laplacian blur & exposure scoring, IR night detection, and client-side EXIF GPS stripping.",
                Icon: Camera,
              },
              {
                index: "03",
                title: "Motion & Video",
                image: "/images/hero-motion.jpg",
                href: "/analyze#section-video",
                desc: "Extracted keyframe strip, audio-track detection, and synced detection timelines with bounding-box overlays.",
                Icon: Video,
              },
            ].map((m, i) => (
              <Reveal key={m.index} delay={i * 0.08}>
                <Link
                  to={m.href}
                  className="group block overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-sm)]"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={m.image}
                      alt={m.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full bg-black/50 px-3 py-1 font-mono text-[10px] text-[#24A17B] backdrop-blur-sm">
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
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FULL-BLEED PARALLAX HABITAT BANNER */}
      <ParallaxBanner />

      {/* 5. INTERACTIVE FILTERABLE SPECIES SPOTLIGHT GALLERY */}
      <section className="border-b border-[var(--hairline)] bg-[var(--surface)] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow">Species Reference</span>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Nilgiri Wildlife Spotlight
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
                A glimpse of the calibrated habitats and indicator species
                monitored across the observatory.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-elevated)] p-1">
              {["All", "Shola Forest", "Grassland", "Scrub"].map((hab) => {
                const active = habitatFilter === hab;
                return (
                  <button
                    key={hab}
                    type="button"
                    onClick={() => setHabitatFilter(hab)}
                    className={clsx(
                      "relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "text-[#0D1210]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="species-habitat-pill"
                        transition={{ duration: 0.3, ease: EXPO_EASE }}
                        className="absolute inset-0 rounded-full bg-[#24A17B]"
                      />
                    )}
                    <span className="relative z-10">{hab}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <motion.div
            layout
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {filteredSpecies.map((sp) => (
                <motion.div
                  layout
                  key={sp.common}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.35, ease: EXPO_EASE }}
                  className="group overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]"
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={sp.src}
                      alt={sp.alt}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 rounded-full bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-[#24A17B] backdrop-blur-sm">
                      {sp.habitat}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-sm font-bold">
                      {sp.common}
                    </h3>
                    <p className="mt-0.5 font-mono text-[10px] italic text-[var(--text-muted)]">
                      {sp.scientific}
                    </p>
                    <p className="mt-2 font-mono text-[10px] text-[var(--leaf)]">
                      {sp.modality}
                    </p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      {/* 6. FOUR OPEN-SET VERDICTS */}
      <section className="border-b border-[var(--hairline)] bg-[var(--surface-elevated)] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">Open-Set Classification</span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Four honest verdicts — never forced
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              When a wildlife signal falls outside known species clusters,
              Zyrex AI flags it as a novel candidate rather than guessing.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Known species",
                desc: "High-confidence match inside calibrated Nilgiri species clusters and expected habitat.",
                Icon: CheckCircle2,
                color: "text-[var(--fern)]",
              },
              {
                title: "Novel candidate",
                desc: "Outside the 2.4σ novelty boundary. Flagged for specialist review, never forced.",
                Icon: Sparkles,
                color: "text-[var(--eyeshine)]",
              },
              {
                title: "Noise",
                desc: "Abiotic rain, wind, or sensor interference below the biological signal gate.",
                Icon: VolumeX,
                color: "text-[var(--text-muted)]",
              },
              {
                title: "Ambiguous",
                desc: "Overlapping calls or low SNR preventing a confident single assignment.",
                Icon: HelpCircle,
                color: "text-amber-500",
              },
            ].map((v, i) => (
              <Reveal
                key={v.title}
                delay={i * 0.06}
                className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-subtle)] p-6 transition-all hover:-translate-y-0.5 hover:border-[var(--hairline-strong)]"
              >
                <v.Icon className={`h-5 w-5 ${v.color}`} />
                <h3 className="mt-4 font-display text-sm font-bold">
                  {v.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {v.desc}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. RIPARIAN FIELD FEATURE + 3-STEP PIPELINE */}
      <section className="bg-[var(--surface)] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl space-y-16">
          <div className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)] lg:grid-cols-12">
            <div className="relative h-64 overflow-hidden lg:col-span-5 lg:h-full">
              <img
                src="/images/habitat-stream.jpg"
                alt="Serene mountain stream flowing over mossy boulders in a Nilgiri shola woodland"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="space-y-6 p-8 lg:col-span-7">
              <div>
                <span className="eyebrow">How It Works</span>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Local-first inspection from field card to verdict
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    Icon: ShieldCheck,
                    title: "Validate",
                    desc: "Magic-byte sniff, SHA-256 hash & EXIF GPS strip in workers.",
                  },
                  {
                    Icon: Layers,
                    title: "Pair",
                    desc: "Group nearby audio, frames, and clips into single events.",
                  },
                  {
                    Icon: Radar,
                    title: "Detect",
                    desc: "Open-set novelty check & synced video detection timeline.",
                  },
                ].map((step) => (
                  <div
                    key={step.title}
                    className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-subtle)] p-4"
                  >
                    <step.Icon className="h-4 w-4 text-[var(--leaf)]" />
                    <h3 className="mt-2.5 font-display text-sm font-bold">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 8. INTERACTIVE FAQ ACCORDION */}
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <span className="eyebrow justify-center">Field Notes</span>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Frequently asked questions
              </h2>
            </div>

            <div className="mt-8 divide-y divide-[var(--hairline)] overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface-elevated)]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={clsx(
                          "h-4 w-4 shrink-0 text-[var(--leaf)] transition-transform duration-300",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: EXPO_EASE }}
                          className="overflow-hidden"
                        >
                          <p className="px-6 pb-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 9. CLOSING CTA BANNER */}
          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl bg-[#0D1210] px-8 py-12 text-center text-white sm:flex-row sm:text-left">
            <div className="flex items-start gap-4">
              <Cpu className="mt-1 hidden h-6 w-6 shrink-0 text-[#24A17B] sm:block" />
              <div>
                <h3 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Ready to analyse field observations?
                </h3>
                <p className="mt-1.5 text-sm text-white/70">
                  Upload audio, images, or video independently — or test
                  instantly with built-in Nilgiri sample files.
                </p>
              </div>
            </div>
            <Link
              to="/analyze"
              className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#146B51] px-7 py-3.5 text-sm font-semibold text-[#F4F2E8] shadow-[0_0_24px_rgba(20,107,81,0.45)] transition-colors hover:bg-[#1E8768]"
            >
              <span>Start Analysis</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
