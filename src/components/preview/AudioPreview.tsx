import { useEffect, useRef, useState } from "react";
import type { StagedFile } from "@/store/studioStore";
import { formatDb, formatDuration } from "@/lib/format";
import type { SpectrogramResponse } from "@/workers/spectrogram.worker";

interface AudioPreviewProps {
  file: StagedFile;
}

export function AudioPreview({ file }: AudioPreviewProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(file.durationSec ?? 0);
  const [speed, setSpeed] = useState(1);
  const [style, setStyle] = useState<"heatmap" | "songsheet">("heatmap");
  const [info, setInfo] = useState<{
    sampleRate: number;
    channels: number;
    rms: number;
    clipped: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let worker: Worker | null = null;

    const decodeAndRender = async () => {
      const ctx = new AudioContext();
      try {
        const buf = await file.file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(buf);
        if (cancelled) return;

        setDuration(decoded.duration);
        const ch = decoded.getChannelData(0);

        // Compute RMS & clipping
        let sumSq = 0;
        let clipped = false;
        const step = Math.max(1, Math.floor(ch.length / 20000));
        let count = 0;
        for (let i = 0; i < ch.length; i += step) {
          const v = Math.abs(ch[i] ?? 0);
          if (v >= 0.99) clipped = true;
          sumSq += v * v;
          count++;
        }
        const rms = Math.sqrt(sumSq / Math.max(1, count));
        setInfo({
          sampleRate: decoded.sampleRate,
          channels: decoded.numberOfChannels,
          rms,
          clipped,
        });

        // Draw waveform
        const wCanvas = waveCanvasRef.current;
        if (wCanvas) {
          const c = wCanvas.getContext("2d");
          if (c) {
            c.clearRect(0, 0, wCanvas.width, wCanvas.height);
            const bars = wCanvas.width;
            const blockSize = Math.max(1, Math.floor(ch.length / bars));
            const mid = wCanvas.height / 2;
            c.fillStyle = "#4c7a52";
            for (let x = 0; x < bars; x++) {
              let peak = 0;
              const start = x * blockSize;
              for (let j = 0; j < blockSize; j += Math.max(1, Math.floor(blockSize / 8))) {
                const v = Math.abs(ch[start + j] ?? 0);
                if (v > peak) peak = v;
              }
              const h = Math.max(1, peak * mid * 0.92);
              c.fillRect(x, mid - h, 1, h * 2);
            }
          }
        }

        // Compute spectrogram in worker
        if (typeof Worker !== "undefined") {
          worker = new Worker(
            new URL("../../workers/spectrogram.worker.ts", import.meta.url),
            { type: "module" }
          );
          const samplesCopy = new Float32Array(ch);
          worker.onmessage = (e: MessageEvent<SpectrogramResponse>) => {
            if (cancelled) return;
            const { frames, bins, data } = e.data;
            const sCanvas = specCanvasRef.current;
            if (!sCanvas) return;
            const sc = sCanvas.getContext("2d");
            if (!sc) return;

            const img = sc.createImageData(sCanvas.width, sCanvas.height);
            for (let px = 0; px < sCanvas.width; px++) {
              const fIdx = Math.min(
                frames - 1,
                Math.floor((px / sCanvas.width) * frames)
              );
              for (let py = 0; py < sCanvas.height; py++) {
                const bIdx = Math.min(
                  bins - 1,
                  Math.floor(((sCanvas.height - 1 - py) / sCanvas.height) * bins)
                );
                const val = data[fIdx * bins + bIdx] ?? 0;
                const offset = (py * sCanvas.width + px) * 4;
                if (style === "songsheet") {
                  // Warm ink on paper
                  const alpha = Math.floor(val * 220);
                  img.data[offset] = 30;
                  img.data[offset + 1] = 58;
                  img.data[offset + 2] = 42;
                  img.data[offset + 3] = alpha;
                } else {
                  // Forest-to-eyeshine heatmap
                  img.data[offset] = Math.floor(16 + val * 239);
                  img.data[offset + 1] = Math.floor(32 + val * 150);
                  img.data[offset + 2] = Math.floor(30 + (1 - val) * 40);
                  img.data[offset + 3] = 255;
                }
              }
            }
            sc.putImageData(img, 0, 0);
          };
          worker.postMessage(
            {
              id: file.id,
              samples: samplesCopy,
              sampleRate: decoded.sampleRate,
            },
            [samplesCopy.buffer]
          );
        }
      } catch {
        // handled by validation
      } finally {
        await ctx.close();
      }
    };

    void decodeAndRender();
    return () => {
      cancelled = true;
      worker?.terminate();
    };
  }, [file.id, file.file, style]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el.play();
      setPlaying(true);
    }
  };

  const seekTo = (ratio: number) => {
    const el = audioRef.current;
    if (!el || !duration) return;
    el.currentTime = Math.max(0, Math.min(duration, ratio * duration));
    setCurrentTime(el.currentTime);
  };

  const progressRatio = duration > 0 ? currentTime / duration : 0;

  return (
    <div className="space-y-3">
      <audio
        ref={audioRef}
        src={file.objectUrl}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => setPlaying(false)}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="rounded-full bg-[var(--accent-primary)] px-3.5 py-1 text-xs font-medium text-[var(--surface)]"
          >
            {playing ? "Pause" : "Play"}
          </button>
          <span className="font-mono text-xs">
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => {
              const s = Number(e.target.value);
              setSpeed(s);
              if (audioRef.current) audioRef.current.playbackRate = s;
            }}
            className="rounded border border-[var(--hairline-strong)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[11px]"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
          </select>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[var(--hairline)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setStyle("heatmap")}
            className={`rounded-full px-2.5 py-0.5 ${style === "heatmap" ? "bg-[var(--accent-primary)] text-[var(--surface)]" : ""}`}
          >
            Heatmap
          </button>
          <button
            type="button"
            onClick={() => setStyle("songsheet")}
            className={`rounded-full px-2.5 py-0.5 ${style === "songsheet" ? "bg-[var(--accent-primary)] text-[var(--surface)]" : ""}`}
          >
            Song sheet
          </button>
        </div>
      </div>

      {/* Waveform */}
      <div
        className="relative cursor-pointer overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--surface)]"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          seekTo((e.clientX - rect.left) / rect.width);
        }}
      >
        <canvas ref={waveCanvasRef} width={520} height={64} className="w-full h-16 block" />
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-eyeshine"
          style={{ left: `${progressRatio * 100}%` }}
        />
      </div>

      {/* Spectrogram */}
      <div
        className="relative cursor-pointer overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--surface-elevated)]"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          seekTo((e.clientX - rect.left) / rect.width);
        }}
      >
        <canvas ref={specCanvasRef} width={520} height={140} className="w-full h-36 block" />
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-eyeshine"
          style={{ left: `${progressRatio * 100}%` }}
        />
      </div>

      {/* Info chips */}
      {info && (
        <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
          <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
            {(info.sampleRate / 1000).toFixed(1)} kHz
          </span>
          <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
            {info.channels === 1 ? "Mono" : `${info.channels} ch`}
          </span>
          <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
            RMS {formatDb(info.rms)}
          </span>
          {info.clipped && (
            <span className="rounded-full border border-eyeshine/60 bg-eyeshine/15 px-2 py-0.5">
              Preview hint: Clipping detected
            </span>
          )}
          {info.rms < 0.002 && (
            <span className="rounded-full border border-eyeshine/60 bg-eyeshine/15 px-2 py-0.5">
              Preview hint: Looks silent
            </span>
          )}
        </div>
      )}
    </div>
  );
}
