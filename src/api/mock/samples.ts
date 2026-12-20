import { encodeWavPcm16 } from "@/workers/wav.worker";

/**
 * Generates a realistic 4-second synthesised bird-call WAV file in memory.
 */
export function createSampleAudioFile(): File {
  const sampleRate = 22050;
  const duration = 4;
  const length = sampleRate * duration;
  const samples = new Float32Array(length);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    // Soft forest wind floor
    const noise = (Math.random() * 2 - 1) * 0.015;
    let call = 0;

    // Two whistled phrases: 0.6..1.4s and 2.1..3.1s
    if (t >= 0.6 && t <= 1.4) {
      const local = (t - 0.6) / 0.8;
      const env = Math.sin(Math.PI * local);
      const freq = 2400 + 900 * Math.sin(local * Math.PI * 1.5);
      call = Math.sin(2 * Math.PI * freq * t) * 0.45 * env;
    } else if (t >= 2.1 && t <= 3.1) {
      const local = (t - 2.1) / 1.0;
      const env = Math.sin(Math.PI * local);
      const freq = 2900 - 700 * local + 300 * Math.sin(local * 12);
      call = Math.sin(2 * Math.PI * freq * t) * 0.5 * env;
    }

    samples[i] = noise + call;
  }

  const wavBuffer = encodeWavPcm16(samples, sampleRate);
  return new File([wavBuffer], "SHOLA04_dawn_call.wav", {
    type: "audio/wav",
    lastModified: Date.now() - 120_000,
  });
}

/**
 * Generates a camera-trap style PNG image in memory.
 */
export async function createSampleImageFile(): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Misty shola forest gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 420);
    grad.addColorStop(0, "#1d2e24");
    grad.addColorStop(0.6, "#2c4233");
    grad.addColorStop(1, "#18211a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 420);

    // Silhouette trees
    ctx.fillStyle = "#101a14";
    for (let x = 20; x < 640; x += 95) {
      ctx.fillRect(x, 40, 22, 340);
    }

    // Subject silhouette (deer-like form)
    ctx.fillStyle = "#5c4938";
    ctx.beginPath();
    ctx.ellipse(340, 275, 58, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(300, 285, 10, 65);
    ctx.fillRect(365, 285, 10, 65);
    ctx.beginPath();
    ctx.arc(395, 232, 16, 0, Math.PI * 2);
    ctx.fill();

    // Camera-trap stamp
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, 392, 640, 28);
    ctx.fillStyle = "#f1eadb";
    ctx.font = "13px monospace";
    ctx.fillText("CAM04  SHOLA-RIDGE  19-12-2026 06:14:02  14°C", 14, 410);
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  return new File([blob ?? new Blob()], "SHOLA04_dawn_frame.png", {
    type: "image/png",
    lastModified: Date.now() - 90_000,
  });
}

/**
 * Generates a 4-second WebM video in memory using canvas.captureStream + MediaRecorder.
 */
export async function createSampleVideoFile(): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext("2d");

  if (
    typeof MediaRecorder === "undefined" ||
    typeof canvas.captureStream !== "function"
  ) {
    // Fallback minimal blob if MediaRecorder is unavailable (e.g. headless)
    return new File([new Uint8Array(1024)], "SHOLA04_motion.webm", {
      type: "video/webm",
      lastModified: Date.now() - 60_000,
    });
  }

  const stream = canvas.captureStream(15);
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
      ? "video/webm;codecs=vp8"
      : "video/webm",
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<File>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      resolve(
        new File([blob], "SHOLA04_motion.webm", {
          type: "video/webm",
          lastModified: Date.now() - 60_000,
        })
      );
    };
  });

  recorder.start();
  const start = performance.now();
  const durationMs = 2500;

  const draw = () => {
    const elapsed = performance.now() - start;
    const t = Math.min(1, elapsed / durationMs);
    if (ctx) {
      ctx.fillStyle = "#16241b";
      ctx.fillRect(0, 0, 480, 270);
      // Moving wildlife silhouette
      const x = 80 + t * 300;
      const y = 165 + Math.sin(t * Math.PI * 4) * 6;
      ctx.fillStyle = "#8fa67c";
      ctx.beginPath();
      ctx.ellipse(x, y, 36, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dce6e0";
      ctx.font = "11px monospace";
      ctx.fillText(`CAM04  t=${(elapsed / 1000).toFixed(1)}s`, 12, 252);
    }
    if (elapsed < durationMs) {
      requestAnimationFrame(draw);
    } else {
      recorder.stop();
    }
  };
  requestAnimationFrame(draw);

  return done;
}
