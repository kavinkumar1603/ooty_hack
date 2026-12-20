import { APP_CONFIG } from "@/config";
import { useStudioStore } from "@/store/studioStore";
import { usePrefsStore } from "@/store/prefsStore";

export function MetadataForm() {
  const {
    selectedObservationId,
    observations,
    updateMetadata,
    copyMetadataToAll,
    observationOrder,
  } = useStudioStore();
  const { stripLocation, setStripLocation, setLastFieldDefaults } =
    usePrefsStore();

  const obs = selectedObservationId
    ? observations[selectedObservationId]
    : undefined;

  if (!obs) {
    return (
      <div className="border border-[var(--hairline)] bg-[var(--surface-elevated)] p-5 text-xs text-[var(--text-secondary)]">
        <span className="eyebrow mb-2">Field Metadata</span>
        <p className="mt-1">Select an observation to edit field metadata.</p>
      </div>
    );
  }

  const meta = obs.metadata;

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      updateMetadata(obs.id, {
        lat: Number(pos.coords.latitude.toFixed(5)),
        lng: Number(pos.coords.longitude.toFixed(5)),
      });
    });
  };

  return (
    <div className="space-y-4 border border-[var(--hairline)] bg-[var(--surface-elevated)] p-5">
      <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
        <div>
          <span className="eyebrow">Field Metadata</span>
          <h3 className="mt-1 font-display text-xl font-normal">{obs.label}</h3>
        </div>
        {observationOrder.length > 1 && (
          <button
            type="button"
            onClick={() => copyMetadataToAll(obs.id)}
            className="rounded-full border border-[var(--hairline-strong)] px-2.5 py-1 font-mono text-[10px] uppercase hover:bg-[var(--surface)]"
          >
            Copy to all
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="kicker block mb-1">Site</span>
          <select
            value={meta.siteId ?? ""}
            onChange={(e) => {
              updateMetadata(obs.id, { siteId: e.target.value || undefined });
              setLastFieldDefaults(e.target.value, undefined, undefined);
            }}
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          >
            <option value="">Select site…</option>
            {APP_CONFIG.sites.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="kicker block mb-1">Recorder / Camera ID</span>
          <input
            type="text"
            value={meta.recorderId ?? ""}
            placeholder="e.g. CAM04"
            onChange={(e) => {
              updateMetadata(obs.id, {
                recorderId: e.target.value || undefined,
              });
              setLastFieldDefaults(undefined, e.target.value, undefined);
            }}
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          />
        </label>

        <label className="block">
          <span className="kicker mb-1 flex items-center justify-between">
            <span>Date &amp; time</span>
            {meta.timestampSource && (
              <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-[9px]">
                from {meta.timestampSource}
              </span>
            )}
          </span>
          <input
            type="datetime-local"
            value={meta.timestamp ?? ""}
            onChange={(e) =>
              updateMetadata(obs.id, {
                timestamp: e.target.value || undefined,
                timestampSource: "manual",
              })
            }
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          />
        </label>

        <label className="block">
          <span className="kicker block mb-1">Habitat</span>
          <select
            value={meta.habitat ?? ""}
            onChange={(e) => {
              updateMetadata(obs.id, { habitat: e.target.value || undefined });
              setLastFieldDefaults(undefined, undefined, e.target.value);
            }}
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          >
            <option value="">Select habitat…</option>
            {APP_CONFIG.habitats.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="kicker block mb-1">Latitude</span>
          <input
            type="number"
            step="0.0001"
            value={meta.lat ?? ""}
            placeholder="11.4102"
            onChange={(e) =>
              updateMetadata(obs.id, {
                lat: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
          />
        </label>
        <label className="block">
          <span className="kicker block mb-1">Longitude</span>
          <input
            type="number"
            step="0.0001"
            value={meta.lng ?? ""}
            placeholder="76.6950"
            onChange={(e) =>
              updateMetadata(obs.id, {
                lng: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
          />
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs hover:bg-[var(--surface-elevated)]"
          >
            Use my location
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <label className="block">
          <span className="kicker block mb-1">Altitude (m)</span>
          <input
            type="number"
            value={meta.altitudeM ?? ""}
            onChange={(e) =>
              updateMetadata(obs.id, {
                altitudeM: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
          />
        </label>
        <label className="block">
          <span className="kicker block mb-1">Temp (°C)</span>
          <input
            type="number"
            value={meta.tempC ?? ""}
            onChange={(e) =>
              updateMetadata(obs.id, {
                tempC: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
          />
        </label>
        <label className="block">
          <span className="kicker block mb-1">Humidity (%)</span>
          <input
            type="number"
            min={0}
            max={100}
            value={meta.humidity ?? ""}
            onChange={(e) =>
              updateMetadata(obs.id, {
                humidity: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
          />
        </label>
      </div>

      <label className="block">
        <span className="kicker block mb-1">Field Notes</span>
        <textarea
          rows={2}
          value={meta.notes ?? ""}
          placeholder="Weather, canopy height, behaviour…"
          onChange={(e) =>
            updateMetadata(obs.id, { notes: e.target.value || undefined })
          }
          className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
        />
      </label>

      <label className="flex items-start gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--surface)]/70 p-2.5 text-xs">
        <input
          type="checkbox"
          checked={stripLocation}
          onChange={(e) => setStripLocation(e.target.checked)}
          className="mt-0.5 accent-[var(--accent-primary)]"
        />
        <span>
          <strong>Strip location from the files I upload</strong>
          <span className="block text-[11px] text-[var(--text-secondary)]">
            Removes EXIF GPS client-side by re-encoding images before upload.
          </span>
        </span>
      </label>
    </div>
  );
}
