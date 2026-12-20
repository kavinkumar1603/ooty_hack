import { describe, expect, it } from "vitest";
import { proposeObservationGroups, filenameStem } from "@/lib/files/pair";
import { encodeWavPcm16 } from "@/workers/wav.worker";
import { analyzeImageQuality } from "@/workers/quality.worker";
import { mockServer } from "@/api/mock/mockServer";

describe("Observation pairing", () => {
  it("extracts clean filename stems", () => {
    expect(filenameStem("CAM04_0214_audio.wav")).toBe("cam04_0214");
    expect(filenameStem("CAM04_0214_img.jpg")).toBe("cam04_0214");
  });

  it("pairs different modalities within 5 minutes or matching stem", () => {
    const t = Date.now();
    const groups = proposeObservationGroups([
      { id: "1", name: "SHOLA01_audio.wav", kind: "audio", timestamp: t },
      { id: "2", name: "SHOLA01_img.jpg", kind: "image", timestamp: t + 60_000 },
      { id: "3", name: "OTHER_img.jpg", kind: "image", timestamp: t + 900_000 },
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.itemIds).toEqual(["1", "2"]);
    expect(groups[1]?.itemIds).toEqual(["3"]);
  });
});

describe("WAV encoder", () => {
  it("writes a valid 44-byte RIFF/WAVE header and 16-bit PCM payload", () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1]);
    const buf = encodeWavPcm16(samples, 22050);
    expect(buf.byteLength).toBe(44 + samples.length * 2);
    const view = new DataView(buf);
    const riff = String.fromCharCode(
      view.getUint8(0),
      view.getUint8(1),
      view.getUint8(2),
      view.getUint8(3)
    );
    expect(riff).toBe("RIFF");
    expect(view.getUint32(24, true)).toBe(22050);
    expect(view.getUint16(34, true)).toBe(16);
  });
});

describe("Image quality scoring", () => {
  it("scores a flat dark image as blurred and dark", () => {
    const w = 32;
    const h = 32;
    const data = new Uint8ClampedArray(w * h * 4).fill(10);
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    const res = analyzeImageQuality(w, h, data);
    expect(res.verdict).toBe("blurred");
    expect(res.exposure).toBe("dark");
  });
});

describe("Mock server determinism", () => {
  it("produces identical decisions for the same seedKey", () => {
    const a = mockServer.submitObservation({
      seedKey: "deterministic-seed-123",
      modalities: ["audio", "image"],
      metadata: { habitat: "shola forest" },
    });
    const b = mockServer.submitObservation({
      seedKey: "deterministic-seed-123",
      modalities: ["audio", "image"],
      metadata: { habitat: "shola forest" },
    });
    const statusA = mockServer.getJobStatus(a.jobId);
    const statusB = mockServer.getJobStatus(b.jobId);
    expect(statusA.stage).toBe(statusB.stage);
  });
});
