export interface QualityRequest {
  id: string;
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface QualityResult {
  id: string;
  blurScore: number; // variance of Laplacian
  brightness: number; // 0..255
  contrast: number; // std dev of luminance
  lowSaturation: boolean; // IR / night guess
  verdict: "sharp" | "soft" | "blurred";
  exposure: "dark" | "balanced" | "bright";
}

export function analyzeImageQuality(
  width: number,
  height: number,
  data: Uint8ClampedArray
): Omit<QualityResult, "id"> {
  const n = width * height;
  const gray = new Float32Array(n);
  let sumLum = 0;
  let sumSat = 0;

  for (let i = 0; i < n; i++) {
    const idx = i * 4;
    const r = data[idx] ?? 0;
    const g = data[idx + 1] ?? 0;
    const b = data[idx + 2] ?? 0;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = lum;
    sumLum += lum;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    sumSat += maxC > 0 ? (maxC - minC) / maxC : 0;
  }

  const brightness = sumLum / Math.max(1, n);
  const avgSat = sumSat / Math.max(1, n);

  let varLum = 0;
  for (let i = 0; i < n; i++) {
    const d = (gray[i] ?? 0) - brightness;
    varLum += d * d;
  }
  const contrast = Math.sqrt(varLum / Math.max(1, n));

  // Variance of 3x3 Laplacian
  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = gray[y * width + x] ?? 0;
      const up = gray[(y - 1) * width + x] ?? 0;
      const dn = gray[(y + 1) * width + x] ?? 0;
      const lf = gray[y * width + (x - 1)] ?? 0;
      const rt = gray[y * width + (x + 1)] ?? 0;
      const lap = up + dn + lf + rt - 4 * c;
      lapSum += lap;
      lapSqSum += lap * lap;
      count++;
    }
  }
  const lapMean = lapSum / Math.max(1, count);
  const blurScore = lapSqSum / Math.max(1, count) - lapMean * lapMean;

  const verdict: "sharp" | "soft" | "blurred" =
    blurScore >= 120 ? "sharp" : blurScore >= 40 ? "soft" : "blurred";
  const exposure: "dark" | "balanced" | "bright" =
    brightness < 45 ? "dark" : brightness > 215 ? "bright" : "balanced";

  return {
    blurScore,
    brightness,
    contrast,
    lowSaturation: avgSat < 0.08,
    verdict,
    exposure,
  };
}

if (typeof self !== "undefined") {
  self.onmessage = (e: MessageEvent<QualityRequest>) => {
    const { id, width, height, data } = e.data;
    const result = analyzeImageQuality(width, height, data);
    self.postMessage({ id, ...result });
  };
}
