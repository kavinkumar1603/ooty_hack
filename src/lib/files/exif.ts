import exifr from "exifr";

export interface ExifData {
  timestamp?: number;
  lat?: number;
  lng?: number;
  cameraModel?: string;
}

export async function extractExif(file: File): Promise<ExifData> {
  try {
    const parsed = await exifr.parse(file, {
      pick: [
        "DateTimeOriginal",
        "CreateDate",
        "latitude",
        "longitude",
        "Make",
        "Model",
      ],
    });
    if (!parsed || typeof parsed !== "object") return {};

    const rawDate = parsed.DateTimeOriginal ?? parsed.CreateDate;
    const timestamp =
      rawDate instanceof Date ? rawDate.getTime() : undefined;

    const lat =
      typeof parsed.latitude === "number" && Number.isFinite(parsed.latitude)
        ? parsed.latitude
        : undefined;
    const lng =
      typeof parsed.longitude === "number" && Number.isFinite(parsed.longitude)
        ? parsed.longitude
        : undefined;

    const modelParts = [parsed.Make, parsed.Model].filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    );

    return {
      timestamp,
      lat,
      lng,
      cameraModel: modelParts.length > 0 ? modelParts.join(" ") : undefined,
    };
  } catch {
    return {};
  }
}

/**
 * Strips EXIF/GPS metadata from an image by re-encoding through an offscreen canvas.
 */
export async function stripImageLocation(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const outType =
    file.type === "image/png" || file.type === "image/webp"
      ? file.type
      : "image/jpeg";

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, outType, 0.92)
  );
  if (!blob) return file;
  return new File([blob], file.name, {
    type: outType,
    lastModified: file.lastModified,
  });
}
