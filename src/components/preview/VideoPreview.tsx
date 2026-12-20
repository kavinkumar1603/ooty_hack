import { useEffect, useRef, useState } from "react";
import { useStudioStore, type StagedFile } from "@/store/studioStore";
import { formatDuration } from "@/lib/format";

interface Keyframe {
  time: number;
  dataUrl: string;
}

export function VideoPreview({ file }: { file: StagedFile }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const updateFile = useStudioStore((s) => s.updateFile);
  const [keyframes, setKeyframes] = useState<Keyframe[]>([]);
  const [selectedTimes, setSelectedTimes] = useState<number[]>(
    file.selectedKeyframes ?? []
  );

  useEffect(() => {
    let cancelled = false;
    const sampleFrames = async () => {
      const v = document.createElement("video");
      v.muted = true;
      v.preload = "auto";
      v.src = file.objectUrl;

      await new Promise<void>((resolve) => {
        v.onloadedmetadata = () => resolve();
        v.onerror = () => resolve();
      });

      const dur = v.duration || file.durationSec || 4;
      const count = 8;
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 90;
      const ctx = canvas.getContext("2d");
      const frames: Keyframe[] = [];

      for (let i = 0; i < count; i++) {
        if (cancelled) break;
        const t = (dur * (i + 0.5)) / count;
        v.currentTime = t;
        await new Promise<void>((resolve) => {
          v.onseeked = () => resolve();
          setTimeout(resolve, 250);
        });
        if (ctx && v.videoWidth > 0) {
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          frames.push({
            time: Number(t.toFixed(2)),
            dataUrl: canvas.toDataURL("image/jpeg", 0.7),
          });
        }
      }

      if (!cancelled && frames.length > 0) {
        setKeyframes(frames);
        const times = frames.map((f) => f.time);
        setSelectedTimes(times);
        updateFile(file.id, { selectedKeyframes: times });
      }
    };

    void sampleFrames();
    return () => {
      cancelled = true;
    };
  }, [file.id, file.objectUrl, file.durationSec, updateFile]);

  const toggleTime = (t: number) => {
    const next = selectedTimes.includes(t)
      ? selectedTimes.filter((x) => x !== t)
      : [...selectedTimes, t];
    setSelectedTimes(next);
    updateFile(file.id, { selectedKeyframes: next });
  };

  return (
    <div className="space-y-3">
      <video
        ref={videoRef}
        src={file.objectUrl}
        controls
        onKeyDown={(e) => {
          const v = videoRef.current;
          if (!v) return;
          if (e.key === ",") {
            v.currentTime = Math.max(0, v.currentTime - 1 / 24);
          } else if (e.key === ".") {
            v.currentTime = Math.min(v.duration || 0, v.currentTime + 1 / 24);
          }
        }}
        className="w-full max-h-64 rounded-xl border border-[var(--hairline)] bg-black"
      />

      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
        {file.durationSec !== undefined && (
          <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
            {formatDuration(file.durationSec)}
          </span>
        )}
        {file.width && file.height && (
          <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
            {file.width}×{file.height}
          </span>
        )}
        <span className="rounded-full border border-[var(--hairline)] px-2 py-0.5">
          {file.hasAudioTrack === false ? "No audio track" : "Audio track detected"}
        </span>
      </div>

      {keyframes.length > 0 && (
        <div>
          <span className="kicker block mb-1.5">
            Keyframes ({selectedTimes.length}/{keyframes.length} selected)
          </span>
          <div className="grid grid-cols-4 gap-2">
            {keyframes.map((kf) => {
              const checked = selectedTimes.includes(kf.time);
              return (
                <div
                  key={kf.time}
                  className="group relative overflow-hidden rounded-lg border border-[var(--hairline)]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (videoRef.current) videoRef.current.currentTime = kf.time;
                    }}
                    className="block w-full"
                  >
                    <img
                      src={kf.dataUrl}
                      alt={`Frame at ${kf.time}s`}
                      className="h-14 w-full object-cover"
                    />
                  </button>
                  <label className="flex items-center justify-between bg-[var(--surface)]/90 px-1.5 py-0.5 font-mono text-[9px]">
                    <span>{kf.time}s</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTime(kf.time)}
                      className="accent-[var(--accent-primary)]"
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
