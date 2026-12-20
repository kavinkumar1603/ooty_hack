import { useEffect } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { usePrefsStore } from "@/store/prefsStore";
import { useQueueStore } from "@/store/queueStore";
import { Header } from "@/components/ui/Header";
import { HomePage } from "@/features/home/HomePage";
import { StudioPage } from "@/features/studio/StudioPage";
import { QueuePage } from "@/features/queue/QueuePage";
import { CasePage } from "@/features/case/CasePage";
import { SettingsPage } from "@/features/settings/SettingsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000,
    },
  },
});

function EditorialFooter() {
  const useMock = usePrefsStore((s) => s.useMock);

  return (
    <footer className="relative overflow-hidden bg-[var(--surface-olive-deep)] text-white">
      {/* Atmospheric wildlife canopy photograph backdrop */}
      <img
        src="/images/hero-acoustic.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#25281B]/82"
      />

      <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="border-b border-white/15 pb-8">
          <p className="font-script-brush text-5xl text-[var(--sage-wave)] sm:text-6xl">
            Wild nature
          </p>
          <h2 className="-mt-1 font-display text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
            Canopy<span className="text-[var(--leaf)]">Scope</span> Field Studio
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-8 py-10 sm:grid-cols-3">
          <div className="space-y-2 text-sm text-white/80">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--sand)]">
              Observatory
            </p>
            <p>CanopyScope Biodiversity Platform</p>
            <p>Nilgiri Biosphere Field Network</p>
          </div>

          <div className="space-y-2 text-sm text-white/80">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--sand)]">
              Platform
            </p>
            <div className="flex flex-col items-start gap-1.5">
              <Link to="/" className="hover:text-white">
                Upload Studio →
              </Link>
              <Link to="/jobs" className="hover:text-white">
                Analysis Queue →
              </Link>
              <Link to="/settings" className="hover:text-white">
                Pipeline Settings →
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-sm text-white/80 sm:text-right">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--sand)]">
              Data &amp; Privacy
            </p>
            <p>Local-first inspection &amp; EXIF GPS stripping</p>
            <p className="font-mono text-xs text-white/60">
              Mode: {useMock ? "Offline demo data" : "Live API backend"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/65">
          <span className="font-display text-base text-white">
            Canopy<em className="italic font-normal">scope</em>
          </span>
          <span className="text-[var(--sand)]">
            Open-set wildlife recognition · Never forced into a known label
          </span>
          <span className="font-mono text-[11px]">
            Audio · Sight · Motion
          </span>
        </div>
      </div>

      {/* Thin botanical bottom edge strip */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#2B2E1E] via-[var(--sand-deep)] to-[#2B2E1E]" />
    </footer>
  );
}

export function App() {
  const theme = usePrefsStore((s) => s.theme);
  const hasActiveUploads = useQueueStore((s) =>
    Object.values(s.jobs).some((j) => j.stage === "uploading")
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasActiveUploads) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasActiveUploads]);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/analyze" element={<StudioPage />} />
                <Route path="/jobs" element={<QueuePage />} />
                <Route path="/case/:id" element={<CasePage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </main>
            <EditorialFooter />
          </div>
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}

export default App;
