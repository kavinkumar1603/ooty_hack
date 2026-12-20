# CanopyScope — Upload Studio

## Architecture

- **Framework:** React 18 + TypeScript (strict, no `any`) + Vite + Tailwind CSS.
- **State:**
  - `studioStore` (Zustand): staged `File` references, observation groups, validation issues, and per-observation metadata.
  - `queueStore` (Zustand + `sessionStorage`): active/completed upload & analysis jobs.
  - `prefsStore` (Zustand + `localStorage`): theme (`day`/`night`), `useMock`, `apiBaseUrl`, `videoStrategy`, `stripLocation`, `simulateErrors`, and field defaults.
  - TanStack Query: server state for `/api/jobs/{jobId}` polling and `/api/observations/{id}`.
- **Web Workers:**
  - `src/workers/hash.worker.ts`: SHA-256 hashing via `SubtleCrypto`.
  - `src/workers/spectrogram.worker.ts`: STFT + mel-bin spectrogram computation.
  - `src/workers/wav.worker.ts`: 16-bit PCM WAV encoding.
  - `src/workers/quality.worker.ts`: Variance-of-Laplacian blur, brightness, contrast, and saturation scoring.

## Switching to the Real Backend

Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL=https://your-api.example.com` in `.env.local`, or toggle **Mock backend mode** off in `/settings`.

### API Contract

- `GET /api/capabilities` → `{ supports: { video: boolean, batch: boolean, resumable: boolean }, limits?: { ... } }`
- `GET /api/files/exists?hash=...` → `{ exists: boolean, observationId?: string }`
- `POST /api/observations/analyze` (`multipart/form-data`: `audio?`, `image?`, `video?`, `frames[]?`, `frameTimes?`, `metadata`) → `{ jobId: string }`
- `GET /api/jobs/{jobId}` → `JobStatus`
- `DELETE /api/jobs/{jobId}` → cancel
- `GET /api/observations/{id}` → `Observation`

## Video Strategies

1. **Server-side (`supports.video: true`):** Uploads the original video file directly.
2. **Browser split (`supports.video: false`, default in mock mode):** Extracts keyframes and audio client-side, keeping `frameTimes` so detections map back to video timestamps on `/case/:id`.

## Adding a New File Type

1. Add extensions and limits to `APP_CONFIG.limits` in `src/config.ts`.
2. Update `kindFromExtension` / `sniffFile` in `src/lib/files/sniff.ts`.
3. Add decode/dimension checks in `src/lib/files/validate.ts`.
4. Add a preview component in `src/components/preview/` and wire it in `StudioPage.tsx`.
