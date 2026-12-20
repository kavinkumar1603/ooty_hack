let hashWorker: Worker | null = null;
const pending = new Map<
  string,
  { resolve: (h: string) => void; reject: (e: Error) => void }
>();

function getWorker(): Worker | null {
  if (typeof Worker === "undefined") return null;
  if (!hashWorker) {
    hashWorker = new Worker(
      new URL("../../workers/hash.worker.ts", import.meta.url),
      { type: "module" }
    );
    hashWorker.onmessage = (
      e: MessageEvent<{ id: string; hash?: string; error?: string }>
    ) => {
      const entry = pending.get(e.data.id);
      if (!entry) return;
      pending.delete(e.data.id);
      if (e.data.hash) entry.resolve(e.data.hash);
      else entry.reject(new Error(e.data.error ?? "Hash failed"));
    };
  }
  return hashWorker;
}

export async function hashFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const worker = getWorker();
  if (!worker) {
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return new Promise<string>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, buffer }, [buffer]);
  });
}
