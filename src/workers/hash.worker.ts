self.onmessage = async (e: MessageEvent<{ id: string; buffer: ArrayBuffer }>) => {
  const { id, buffer } = e.data;
  try {
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
    self.postMessage({ id, hash: hex });
  } catch (err) {
    self.postMessage({
      id,
      error: err instanceof Error ? err.message : "Hashing failed",
    });
  }
};
