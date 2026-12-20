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
    <footer className="relative overflow-hidden bg-[#0A0D0C] text-[#F4F2E8]">
      <img
        src="/images/hero-acoustic.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B0A] via-[#0B1411]/88 to-[#0A0D0C]/92"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-96 rounded-full bg-[radial-gradient(circle,rgba(36,161,123,0.16)_0%,transparent_70%)]"
      />

      <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-white/12 pb-8">
          <div>
            <img
              src="/images/zyrex-logo.png"
              alt="Zyrex AI Logo"
              className="h-11 w-auto object-contain"
            />
            <p className="mt-2 font-mono text-xs tracking-wider text-[#24A17B]">
              Open-Set Wildlife Biodiversity Intelligence
            </p>
          </div>
          <Link
            to="/analyze"
            className="rounded-full bg-[#146B51] px-6 py-2.5 text-xs font-semibold text-[#F4F2E8] shadow-[0_0_24px_rgba(20,107,81,0.45)] transition-colors hover:bg-[#1E8768]"
          >
            Open Analysis Studio →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 py-10 sm:grid-cols-3">
          <div className="space-y-2 text-sm text-[#F4F2E8]/75">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#24A17B]">
              Observatory
            </p>
            <p>Zyrex AI Biodiversity Platform</p>
            <p>Nilgiri Biosphere Field Network</p>
          </div>

          <div className="space-y-2 text-sm text-[#F4F2E8]/75">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#24A17B]">
              Platform
            </p>
            <div className="flex flex-col items-start gap-1.5">
              <Link to="/" className="hover:text-[#F4F2E8]">
                Home →
              </Link>
              <Link to="/analyze" className="hover:text-[#F4F2E8]">
                Analysis Studio →
              </Link>
              <Link to="/jobs" className="hover:text-[#F4F2E8]">
                History →
              </Link>
              <Link to="/settings" className="hover:text-[#F4F2E8]">
                Settings →
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-sm text-[#F4F2E8]/75 sm:text-right">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#24A17B]">
              Data &amp; Privacy
            </p>
            <p>Local-first inspection &amp; EXIF GPS stripping</p>
            <p className="font-mono text-xs text-[#F4F2E8]/55">
              Mode: {useMock ? "Offline demo data" : "Live API backend"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#F4F2E8]/60">
          <span className="font-display font-bold text-[#F4F2E8]">Zyrex AI</span>
          <span className="text-[#24A17B]">
            Open-set wildlife recognition · Never forced into a known label
          </span>
          <span className="font-mono text-[11px]">Audio · Sight · Motion</span>
        </div>
      </div>

      <div className="h-1 w-full bg-gradient-to-r from-[#093628] via-[#24A17B] to-[#093628]" />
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
