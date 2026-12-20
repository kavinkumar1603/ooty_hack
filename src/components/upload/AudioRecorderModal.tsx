import { useEffect, useRef, useState } from "react";
import { encodeWavPcm16 } from "@/workers/wav.worker";
import { formatDuration } from "@/lib/format";

interface AudioRecorderModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (file: File) => void;
}

export function AudioRecorderModal({
  open,
  onClose,
  onSave,
}: AudioRecorderModalProps) {
  const [status, setStatus] = useState<
    "idle" | "recording" | "paused" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!open) return;
    return () => {
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void ctxRef.current?.close();
    };
  }, [open]);

  if (!open) return null;

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setErrorMsg(
        "Microphone capture requires a secure (HTTPS or localhost) context."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const processor = ctx.createScriptProcessor(4096, 1, 1);
      chunksRef.current = [];
      processor.onaudioprocess = (e) => {
        const data = e.inputBuffer.getChannelData(0);
        chunksRef.current.push(new Float32Array(data));
      };
      source.connect(processor);
      processor.connect(ctx.destination);

      setStatus("recording");
      const startTime = Date.now();
      const freqData = new Uint8Array(analyser.frequencyBinCount);

      const draw = () => {
        setElapsedSec((Date.now() - startTime) / 1000);
        analyser.getByteFrequencyData(freqData);
        const canvas = canvasRef.current;
        if (canvas) {
          const c = canvas.getContext("2d");
          if (c) {
            c.clearRect(0, 0, canvas.width, canvas.height);
            const barW = canvas.width / freqData.length;
            for (let i = 0; i < freqData.length; i++) {
              const v = (freqData[i] ?? 0) / 255;
              const h = v * canvas.height;
              c.fillStyle = v > 0.7 ? "#ffb521" : "#4c7a52";
              c.fillRect(i * barW, canvas.height - h, Math.max(1, barW - 1), h);
            }
          }
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      rafRef.current = requestAnimationFrame(draw);
    } catch (err) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Microphone permission was denied."
      );
    }
  };

  const stopAndSave = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    const sampleRate = ctxRef.current?.sampleRate ?? 44100;
    void ctxRef.current?.close();

    const totalLen = chunksRef.current.reduce((acc, c) => acc + c.length, 0);
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of chunksRef.current) {
      merged.set(c, offset);
      offset += c.length;
    }

    const wavBuffer = encodeWavPcm16(merged, sampleRate);
    const file = new File(
      [wavBuffer],
      `field_recording_${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.wav`,
      { type: "audio/wav", lastModified: Date.now() }
    );
    onSave(file);
    setStatus("idle");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Record field audio"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--hairline-strong)] bg-[var(--surface)] p-6 shadow-xl">
        <span className="kicker">Field Recorder</span>
        <h3 className="mt-1 font-display text-xl font-medium">
          Capture ambient sound
        </h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Encodes to 16-bit PCM WAV locally. Maximum 10 minutes.
        </p>

        <canvas
          ref={canvasRef}
          width={380}
          height={90}
          className="mt-4 w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface-elevated)]"
        />

        <div className="mt-3 flex items-center justify-between font-mono text-xs">
          <span>{formatDuration(elapsedSec)}</span>
          <span>{status === "recording" ? "● Recording" : "Ready"}</span>
        </div>

        {status === "error" && (
          <p className="mt-3 rounded-lg border border-alert/40 bg-alert/10 p-2.5 text-xs text-alert">
            {errorMsg}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--hairline-strong)] px-4 py-1.5 text-xs"
          >
            Cancel
          </button>
          {status !== "recording" ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="rounded-full bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-medium text-[var(--surface)]"
            >
              Start microphone
            </button>
          ) : (
            <button
              type="button"
              onClick={stopAndSave}
              className="rounded-full bg-fern px-4 py-1.5 text-xs font-medium text-white"
            >
              Save to tray
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
