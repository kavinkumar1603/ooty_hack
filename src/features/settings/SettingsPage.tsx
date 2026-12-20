import { APP_CONFIG } from "@/config";
import { usePrefsStore, type VideoStrategy } from "@/store/prefsStore";
import { formatBytes } from "@/lib/format";
import { ToggleSwitch } from "@/components/ui/MotionPrimitives";

export function SettingsPage() {
  const {
    theme,
    setTheme,
    useMock,
    setUseMock,
    apiBaseUrl,
    setApiBaseUrl,
    videoStrategy,
    setVideoStrategy,
    stripLocation,
    setStripLocation,
    simulateErrors,
    setSimulateErrors,
    concurrency,
    setConcurrency,
  } = usePrefsStore();

  return (
    <div className="pb-16">
      <section className="bg-[var(--surface-olive)] px-5 py-12 text-white sm:px-8 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <span className="eyebrow eyebrow-light">Preferences</span>
          <h1 className="mt-3 font-display text-4xl font-normal tracking-[-0.02em] sm:text-5xl">
            Pipeline <em className="italic">Settings</em>
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-white/80">
            Configure appearance, privacy defaults, API endpoint mode, and video
            analysis strategies.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-6 px-5 py-10 sm:px-8">
        <section className="divide-y divide-[var(--hairline)] border border-[var(--hairline)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
          <div className="px-6 py-4 bg-[var(--surface-subtle)]">
            <span className="eyebrow">Appearance &amp; Privacy</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-sm font-medium">Color Theme</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Warm parchment (Day) or deep forest dark (Night)
              </p>
            </div>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as "day" | "night")}
              className="rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-4 py-1.5 text-xs"
            >
              <option value="day">Day</option>
              <option value="night">Night</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-sm font-medium">
                Strip location from uploaded images
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Removes EXIF GPS client-side before upload
              </p>
            </div>
            <ToggleSwitch
              checked={stripLocation}
              onChange={setStripLocation}
              label="Strip location from uploaded images"
            />
          </div>
        </section>

        <section className="divide-y divide-[var(--hairline)] border border-[var(--hairline)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
          <div className="px-6 py-4 bg-[var(--surface-subtle)]">
            <span className="eyebrow">Backend &amp; Video Strategy</span>
          </div>

          <div className="flex items-center justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-sm font-medium">Mock backend mode</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Run offline with deterministic simulated results
              </p>
            </div>
            <ToggleSwitch
              checked={useMock}
              onChange={setUseMock}
              label="Mock backend mode"
            />
          </div>

          <div className="px-6 py-5">
            <label className="block">
              <span className="text-sm font-medium">API Base URL</span>
              <input
                type="url"
                value={apiBaseUrl}
                onChange={(e) => setApiBaseUrl(e.target.value)}
                className="mt-2 w-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3.5 py-2 font-mono text-xs"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-sm font-medium">Video analysis mode</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Server video or browser-side audio + keyframe split
              </p>
            </div>
            <select
              value={videoStrategy}
              onChange={(e) => setVideoStrategy(e.target.value as VideoStrategy)}
              className="rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-4 py-1.5 text-xs"
            >
              <option value="auto">Auto (from capabilities)</option>
              <option value="browser">Browser split</option>
              <option value="server">Server video</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-sm font-medium">Upload concurrency</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Parallel observations processed at once (1–4)
              </p>
            </div>
            <input
              type="number"
              min={1}
              max={4}
              value={concurrency}
              onChange={(e) => setConcurrency(Number(e.target.value))}
              className="w-16 border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 py-1.5 text-center font-mono text-xs tabular-nums"
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-sm font-medium">Simulate network errors</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Inject occasional 503s in mock mode to test retry &amp; backoff
              </p>
            </div>
            <ToggleSwitch
              checked={simulateErrors}
              onChange={setSimulateErrors}
              label="Simulate network errors"
            />
          </div>
        </section>

        <section className="border border-[var(--hairline)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)]">
          <span className="eyebrow mb-4">Configured Ingestion Limits</span>
          <div className="grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2 tabular-nums">
            <div className="border border-[var(--hairline)] bg-[var(--surface-subtle)] p-3.5">
              <span className="kicker block">Audio</span>
              <p className="mt-1">
                Max {formatBytes(APP_CONFIG.limits.audio.maxBytes)} · 1s–10m
              </p>
            </div>
            <div className="border border-[var(--hairline)] bg-[var(--surface-subtle)] p-3.5">
              <span className="kicker block">Image</span>
              <p className="mt-1">
                Max {formatBytes(APP_CONFIG.limits.image.maxBytes)} · ≥ 224×224 px
              </p>
            </div>
            <div className="border border-[var(--hairline)] bg-[var(--surface-subtle)] p-3.5">
              <span className="kicker block">Video</span>
              <p className="mt-1">
                Max {formatBytes(APP_CONFIG.limits.video.maxBytes)} · 1s–5m
              </p>
            </div>
            <div className="border border-[var(--hairline)] bg-[var(--surface-subtle)] p-3.5">
              <span className="kicker block">Batch</span>
              <p className="mt-1">
                Max {APP_CONFIG.limits.batch.maxFiles} files ·{" "}
                {formatBytes(APP_CONFIG.limits.batch.maxTotalBytes)} total
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
