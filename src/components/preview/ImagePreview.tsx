import { useEffect, useState } from "react";
import type { StagedFile } from "@/store/studioStore";
import type { QualityResult } from "@/workers/quality.worker";

export function ImagePreview({ file }: { file: StagedFile }) {
  const [zoom, setZoom] = useState(1);
  const [enhance, setEnhance] = useState(false);
  const [quality, setQuality] = useState<Omit<QualityResult, "id"> | null>(null);

  useEffect(() => {
    let cancelled = false;
    let worker: Worker | null = null;

    const runQuality = async () => {
      try {
        const bitmap = await createImageBitmap(file.file);
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
        const w = Math.max(1, Math.round(bitmap.width * scale));
        const h = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          bitmap.close();
          return;
        }
        ctx.drawImage(bitmap, 0, 0, w, h);
        bitmap.close();
        const imgData = ctx.getImageData(0, 0, w, h);

        if (typeof Worker !== "undefined") {
          worker = new Worker(
            new URL("../../workers/quality.worker.ts", import.meta.url),
            { type: "module" }
          );
          worker.onmessage = (e: MessageEvent<QualityResult>) => {
            if (!cancelled) setQuality(e.data);
          };
          worker.postMessage(
            { id: file.id, width: w, height: h, data: imgData.data },
            [imgData.data.buffer]
          );
        }
      } catch {
        // ignore
      }
    };

    void runQuality();
    return () => {
      cancelled = true;
      worker?.terminate();
    };
  }, [file.id, file.file]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
            className="rounded border border-[var(--hairline-strong)] px-2 py-0.5 font-mono text-xs"
          >
            −
          </button>
          <span className="font-mono text-xs">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, z + 0.5))}
            className="rounded border border-[var(--hairline-strong)] px-2 py-0.5 font-mono text-xs"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="rounded border border-[var(--hairline-strong)] px-2 py-0.5 font-mono text-[10px]"
          >
            Fit
          </button>
        </div>

        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={enhance}
            onChange={(e) => setEnhance(e.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          <span>Auto-contrast (preview only)</span>
        </label>
      </div>

      <div className="relative h-64 overflow-auto rounded-xl border border-[var(--hairline)] bg-black/10 flex items-center justify-center">
        <img
          src={file.objectUrl}
          alt={file.name}
          onDoubleClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
          style={{
            transform: `scale(${zoom})`,
            filter: enhance ? "contrast(1.25) brightness(1.08)" : undefined,
          }}
          className="max-h-full max-w-full object-contain transition-transform duration-200"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
        {file.width && file.height && (
          <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
            {file.width}×{file.height} px
          </span>
        )}
        {file.cameraModel && (
          <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
            {file.cameraModel}
          </span>
        )}
        {quality && (
          <>
            <span
              className={`rounded-full border px-2 py-0.5 ${
                quality.verdict === "sharp"
                  ? "border-fern/50 bg-fern/10 text-fern"
                  : "border-eyeshine/60 bg-eyeshine/15"
              }`}
            >
              Preview hint: {quality.verdict}
            </span>
            {quality.exposure === "dark" && (
              <span className="rounded-full border border-eyeshine/60 bg-eyeshine/15 px-2 py-0.5">
                Too dark
              </span>
            )}
            {quality.lowSaturation && (
              <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
                IR / Night frame
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
