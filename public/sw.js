/* global self, caches, clients */
/**
 * Hand-written service worker (§6.9). After one visit the whole deck works
 * with the network unplugged.
 *
 * - Cache name is versioned by the ?v= query on registration (the build id),
 *   so a new deploy installs a fresh cache and deletes the old one.
 * - Static assets (/_next/static, fonts, svg, audio, video): cache-first.
 * - Pages and RSC .txt payloads: cache-first, revalidated in the background.
 *   Page keys ignore the query, so /5?step=2&mode=short hits the cached /5.
 * - Offline navigation to anything uncached falls back to /0.
 * - The page can ask us to warm a list of URLs: {type:'cache-urls', urls, id};
 *   we answer with progress messages {type:'cached', done, total, id}.
 */

const VERSION = new URL(self.location.href).searchParams.get("v") || "1";
const CACHE = `deck-v${VERSION}`;
const ORIGIN = self.location.origin;
const SLIDE_COUNT = 19; // the Prefetcher sends the real list; this is only the install shell

const SHELL = [
  "/",
  ...Array.from({ length: SLIDE_COUNT }, (_, i) => `/${i}`),
  "/presenter",
  "/check",
  "/icon.svg",
];

const STATIC_EXT = /\.(?:js|css|woff2?|ttf|otf|svg|png|ico|mp3|mp4|webm|json)$/i;

/** Is this URL an HTML page of the deck (no file extension, not under /_next)? */
function isDocumentPath(pathname) {
  if (pathname.startsWith("/_next/")) return false;
  const last = pathname.split("/").pop() || "";
  return !last.includes(".");
}

/** Cache key: pages and RSC payloads ignore the query string. */
function keyFor(url) {
  if (isDocumentPath(url.pathname) || url.pathname.endsWith(".txt")) return ORIGIN + url.pathname;
  return url.href;
}

/** A redirected response can't be served for a navigation; rebuild it plainly. */
async function clean(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function put(cache, key, res) {
  if (!res || !res.ok || res.status !== 200 || res.type === "opaque") return;
  await cache.put(key, await clean(res.clone()));
}

// ── lifecycle ────────────────────────────────────────────────────────────

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.allSettled(
        SHELL.map(async (path) => {
          const res = await fetch(path, { cache: "reload" });
          await put(cache, ORIGIN + path, res);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith("deck-v") && n !== CACHE).map((n) => caches.delete(n)));
      await clients.claim();
    })(),
  );
});

// ── fetch ────────────────────────────────────────────────────────────────

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== ORIGIN) return;
  if (url.pathname === "/sw.js") return;
  // An explicit reload (the /check page's download timer) must hit the network.
  if (req.cache === "reload") return;

  if (req.headers.has("range")) {
    event.respondWith(rangeRequest(req, url));
    return;
  }
  const isNav = req.mode === "navigate" || isDocumentPath(url.pathname);
  if (isNav || url.pathname.endsWith(".txt")) {
    event.respondWith(staleWhileRevalidate(event, url, isNav));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || STATIC_EXT.test(url.pathname)) {
    event.respondWith(cacheFirst(req, url));
    return;
  }
  event.respondWith(networkFirst(req, url));
});

async function staleWhileRevalidate(event, url, isNav) {
  const cache = await caches.open(CACHE);
  const key = keyFor(url);
  const cached = await cache.match(key);
  const network = fetch(key, { credentials: "same-origin" })
    .then(async (res) => {
      await put(cache, key, res);
      return res;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const res = await network;
  if (res) return isNav ? clean(res) : res;
  if (isNav) {
    const fallback = (await cache.match(ORIGIN + "/0")) || (await cache.match(ORIGIN + "/"));
    if (fallback) return fallback;
  }
  return Response.error();
}

async function cacheFirst(req, url) {
  const cache = await caches.open(CACHE);
  const key = keyFor(url);
  const cached = await cache.match(key);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    await put(cache, key, res);
    return res;
  } catch {
    return Response.error();
  }
}

async function networkFirst(req, url) {
  const cache = await caches.open(CACHE);
  const key = keyFor(url);
  try {
    const res = await fetch(req);
    await put(cache, key, res);
    return res;
  } catch {
    return (await cache.match(key)) || Response.error();
  }
}

/** Media seeking sends Range requests: go to the network, fall back to the whole cached file. */
async function rangeRequest(req, url) {
  try {
    return await fetch(req);
  } catch {
    const cache = await caches.open(CACHE);
    return (await cache.match(keyFor(url))) || Response.error();
  }
}

// ── warm-up on request from the page ─────────────────────────────────────

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-urls" || !Array.isArray(data.urls)) return;
  event.waitUntil(warm(data.urls, event.source, data.id));
});

async function warm(urls, source, id) {
  const cache = await caches.open(CACHE);
  const queue = urls.slice();
  const total = queue.length;
  let done = 0;

  const report = () => {
    if (source && typeof source.postMessage === "function") {
      source.postMessage({ type: "cached", done, total, id });
    }
  };

  async function worker() {
    while (queue.length) {
      const raw = queue.shift();
      try {
        const url = new URL(raw, ORIGIN);
        if (url.origin === ORIGIN) {
          const key = keyFor(url);
          if (!(await cache.match(key))) {
            const res = await fetch(key, { credentials: "same-origin" });
            await put(cache, key, res);
          }
        }
      } catch {
        // one missing file must not stop the rest
      }
      done++;
      report();
    }
  }

  if (total === 0) report();
  await Promise.all([worker(), worker(), worker(), worker()]);
}
