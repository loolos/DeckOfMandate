import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** GitHub Pages: project sites need /<repo>/; user/org pages use /. */
function githubPagesBase(): string {
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) return "/";
  const name = repo.split("/")[1];
  if (!name) return "/";
  if (name.endsWith(".github.io")) return "/";
  return `/${name}/`;
}

/** Unique per build; the page compares it with /version.json to detect a newer deploy. */
const BUILD_ID = String(Date.now());

/** Emits version.json (never hashed, fetched with cache-busting) next to index.html. */
function versionFile(): Plugin {
  return {
    name: "version-file",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ id: BUILD_ID }),
      });
    },
  };
}

/** Service worker source; `__CACHE__` is the persistent offline cache name (see src/app/offline.ts). */
const SW_SOURCE = `
const CACHE = "deck-of-mandate-offline";
const SCOPE = self.registration.scope;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

async function rangeResponse(req, res) {
  const m = /bytes=(\\d*)-(\\d*)/.exec(req.headers.get("range") || "");
  if (!m || res.status !== 200) return res;
  const buf = await res.arrayBuffer();
  const total = buf.byteLength;
  let start = m[1] === "" ? Math.max(0, total - Number(m[2])) : Number(m[1]);
  let end = m[1] === "" || m[2] === "" ? total - 1 : Math.min(Number(m[2]), total - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + total } });
  const headers = new Headers(res.headers);
  headers.set("Content-Range", "bytes " + start + "-" + end + "/" + total);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.href.startsWith(SCOPE)) return;
  if (url.pathname.endsWith("/version.json")) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(
        async (res) => {
          const cache = await caches.open(CACHE);
          if (res.ok && (await cache.match(SCOPE + "index.html"))) cache.put(SCOPE + "index.html", res.clone());
          return res;
        },
        async () => (await caches.match(SCOPE + "index.html", { cacheName: CACHE, ignoreVary: true })) || Response.error(),
      ),
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
      if (hit) return req.headers.has("range") ? rangeResponse(req, hit) : hit;
      return fetch(req);
    }),
  );
});
`;

/** Emits sw.js and offline-manifest.json (every file of this build) for the menu's offline download. */
function offlineFiles(): Plugin {
  return {
    name: "offline-files",
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((f) => f !== "version.json" && !f.endsWith(".map"));
      this.emitFile({
        type: "asset",
        fileName: "offline-manifest.json",
        source: JSON.stringify({ id: BUILD_ID, files: ["", "index.html", ...files].filter((f, i, a) => a.indexOf(f) === i) }),
      });
      this.emitFile({ type: "asset", fileName: "sw.js", source: SW_SOURCE });
    },
  };
}

export default defineConfig({
  plugins: [react(), versionFile(), offlineFiles()],
  base: githubPagesBase(),
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["src/test/setupLevels.ts"],
    /** The Sun King batch simulations take 3–5 s alone (the default limit is 5 s) and more when files run in parallel. */
    testTimeout: 30_000,
    /** Long batch scripts set these so console output is visible. */
    disableConsoleIntercept:
      process.env.VITEST_LONG_THIRD === "1" ||
      process.env.VITEST_LONG_SECOND_TO_THIRD === "1" ||
      process.env.VITEST_MENU_STANDALONE_LONG === "1",
  },
});
