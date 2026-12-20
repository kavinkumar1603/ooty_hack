export interface SpectrogramRequest {
  id: string;
  samples: Float32Array;
  sampleRate: number;
  fftSize?: number;
  hopSize?: number;
  melBins?: number;
}

export interface SpectrogramResponse {
  id: string;
  frames: number;
  bins: number;
  data: Float32Array; // normalized 0..1, row-major [frame * bins + bin]
  maxFreq: number;
}

function hannWindow(n: number): Float32Array {
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  }
  return w;
}

// Simple radix-2 Cooley-Tukey FFT for real-valued input
function fftMagnitude(re: Float32Array, im: Float32Array): Float32Array {
  const n = re.length;
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (i < j) {
      const tr = re[i] ?? 0;
      const ti = im[i] ?? 0;
      re[i] = re[j] ?? 0;
      im[i] = im[j] ?? 0;
      re[j] = tr;
      im[j] = ti;
    }
    let m = n >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = (-2 * Math.PI) / size;
    for (let i = 0; i < n; i += size) {
      for (let k = 0; k < half; k++) {
        const angle = step * k;
        const wr = Math.cos(angle);
        const wi = Math.sin(angle);
        const idx1 = i + k;
        const idx2 = idx1 + half;
        const r2 = re[idx2] ?? 0;
        const i2 = im[idx2] ?? 0;
        const tr = wr * r2 - wi * i2;
        const ti = wr * i2 + wi * r2;
        re[idx2] = (re[idx1] ?? 0) - tr;
        im[idx2] = (im[idx1] ?? 0) - ti;
        re[idx1] = (re[idx1] ?? 0) + tr;
        im[idx1] = (im[idx1] ?? 0) + ti;
      }
    }
  }

  const halfN = n >> 1;
  const mag = new Float32Array(halfN);
  for (let i = 0; i < halfN; i++) {
    const r = re[i] ?? 0;
    const imv = im[i] ?? 0;
    mag[i] = Math.sqrt(r * r + imv * imv);
  }
  return mag;
}

self.onmessage = (e: MessageEvent<SpectrogramRequest>) => {
  const { id, samples, sampleRate, fftSize = 512, hopSize = 256, melBins = 64 } =
    e.data;

  const win = hannWindow(fftSize);
  const totalFrames = Math.max(
    1,
    Math.min(400, Math.floor((samples.length - fftSize) / hopSize) + 1)
  );
  const stepHop = Math.max(
    hopSize,
    Math.floor((samples.length - fftSize) / Math.max(1, totalFrames))
  );

  const out = new Float32Array(totalFrames * melBins);
  const re = new Float32Array(fftSize);
  const im = new Float32Array(fftSize);
  const halfBins = fftSize >> 1;

  let maxDb = -120;
  const minDb = -90;

  for (let f = 0; f < totalFrames; f++) {
    const start = f * stepHop;
    for (let i = 0; i < fftSize; i++) {
      re[i] = (samples[start + i] ?? 0) * (win[i] ?? 0);
      im[i] = 0;
    }
    const mag = fftMagnitude(re, im);

    for (let b = 0; b < melBins; b++) {
      // Logarithmic bin mapping approximating mel scale
      const t0 = b / melBins;
      const t1 = (b + 1) / melBins;
      const k0 = Math.floor(Math.pow(t0, 1.6) * halfBins);
      const k1 = Math.max(k0 + 1, Math.floor(Math.pow(t1, 1.6) * halfBins));
      let sum = 0;
      for (let k = k0; k < k1 && k < halfBins; k++) {
        sum += mag[k] ?? 0;
      }
      const avg = sum / Math.max(1, k1 - k0);
      const db = 20 * Math.log10(avg + 1e-6);
      if (db > maxDb) maxDb = db;
      out[f * melBins + b] = db;
    }
  }

  const range = Math.max(10, maxDb - minDb);
  for (let i = 0; i < out.length; i++) {
    const norm = ((out[i] ?? minDb) - minDb) / range;
    out[i] = Math.max(0, Math.min(1, norm));
  }

  const response: SpectrogramResponse = {
    id,
    frames: totalFrames,
    bins: melBins,
    data: out,
    maxFreq: sampleRate / 2,
  };
  self.postMessage(response, { transfer: [out.buffer] });
};
