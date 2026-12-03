/**
 * Offline download: the build emits `sw.js` (serves cached files) and `offline-manifest.json`
 * (every file of the build, art and music of all campaigns included). The menu button
 * stores them all in the Cache API so the game runs without a network connection.
 */
export const OFFLINE_CACHE = "deck-of-mandate-offline";
const STORED_KEY = "deck-of-mandate-offline-build";

export type OfflineStatus = "unsupported" | "none" | "ready" | "outdated";

export type OfflineProgress = { done: number; total: number; bytes: number };

const base = () => import.meta.env.BASE_URL;

export function offlineSupported(): boolean {
  return import.meta.env.PROD && typeof navigator !== "undefined" && "serviceWorker" in navigator && "caches" in globalThis;
}

export function registerOfflineWorker(): Promise<unknown> {
  if (!offlineSupported()) return Promise.resolve();
  return navigator.serviceWorker.register(`${base()}sw.js`, { scope: base() }).catch(() => undefined);
}

export function readOfflineStatus(): OfflineStatus {
  if (!offlineSupported()) return "unsupported";
  try {
    const id = localStorage.getItem(STORED_KEY);
    if (!id) return "none";
    return id === __BUILD_ID__ ? "ready" : "outdated";
  } catch {
    return "none";
  }
}

/** Downloads every file in the manifest; resolves when all are cached, throws on any failure. */
export async function downloadOfflinePack(onProgress: (p: OfflineProgress) => void, signal?: AbortSignal): Promise<void> {
  await registerOfflineWorker();
  const res = await fetch(`${base()}offline-manifest.json?t=${Date.now()}`, { cache: "no-store", signal });
  if (!res.ok) throw new Error("manifest");
  const manifest = (await res.json()) as { id: string; files: string[] };
  const urls = manifest.files.map((f) => new URL(base() + f, location.href).href);
  const cache = await caches.open(OFFLINE_CACHE);
  const progress: OfflineProgress = { done: 0, total: urls.length, bytes: 0 };
  onProgress({ ...progress });
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const url = urls[next++]!;
      const r = await fetch(url, { cache: "reload", signal });
      if (!r.ok) throw new Error(url);
      const copy = r.clone();
      await cache.put(url, r);
      progress.bytes += (await copy.blob()).size;
      progress.done++;
      onProgress({ ...progress });
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  // Drop files of older builds.
  const keep = new Set(urls);
  for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
  try {
    localStorage.setItem(STORED_KEY, manifest.id);
  } catch {
    /* storage unavailable: the cache still works, only the status label is lost */
  }
}

export async function clearOfflinePack(): Promise<void> {
  await caches.delete(OFFLINE_CACHE);
  try {
    localStorage.removeItem(STORED_KEY);
  } catch {
    /* ignore */
  }
}
