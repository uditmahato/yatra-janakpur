/** Downloads a JSON file and reports progress from 0 to 1. */
export async function loadJson<T>(url: string, onProgress: (share: number) => void): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}: ${response.status}`);
  const total = Number(response.headers.get('content-length'));
  // Compressed files report a smaller size than they unpack to, so the share is capped.
  if (!response.body || !total) return (await response.json()) as T;

  const reader = response.body.getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    received += value.length;
    onProgress(Math.min(received / total, 1));
  }
  return JSON.parse(await new Blob(parts).text()) as T;
}
