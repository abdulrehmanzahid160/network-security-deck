"use client";

import { useEffect, useState } from "react";
import { deck } from "@/lib/deck";

/**
 * §6.8 Prefetch + §6.9 service worker registration.
 *
 * After the first slide has rendered, registers /sw.js and asks it to cache
 * every slide route, the presenter and check pages, their RSC payloads and
 * every script, stylesheet and font they use. A tiny ink ring in the
 * bottom-right corner fills while that happens, then fades away. If
 * everything is already cached it never appears.
 */

const VERSION = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
const CACHE = `deck-v${VERSION}`;
const CONCURRENCY = 4;
const GIVE_UP_MS = 90_000;

type Phase = "idle" | "busy" | "done";

function isDocumentPath(pathname: string): boolean {
  if (pathname.startsWith("/_next/")) return false;
  const last = pathname.split("/").pop() ?? "";
  return !last.includes(".");
}

/** Same key rule as public/sw.js: pages and RSC payloads ignore the query. */
function keyFor(path: string): string {
  const url = new URL(path, location.origin);
  if (isDocumentPath(url.pathname) || url.pathname.endsWith(".txt")) return url.origin + url.pathname;
  return url.href;
}

/** Every same-origin URL the deck needs offline. */
async function collectUrls(): Promise<string[]> {
  const set = new Set<string>();
  const add = (raw: string | null | undefined) => {
    if (!raw) return;
    try {
      const url = new URL(raw, location.origin);
      if (url.origin !== location.origin || url.pathname === "/sw.js") return;
      set.add(url.pathname + url.search);
    } catch {
      // ignore malformed URLs
    }
  };

  add("/");
  deck.forEach((_, i) => {
    add(`/${i}`);
    add(`/${i}.txt`);
  });
  add("/presenter");
  add("/check");
  add("/icon.svg");

  for (const entry of performance.getEntriesByType("resource")) add(entry.name);
  document.querySelectorAll("script[src]").forEach((el) => add(el.getAttribute("src")));
  document.querySelectorAll("link[href]").forEach((el) => {
    if (/stylesheet|preload|modulepreload|icon/.test(el.getAttribute("rel") ?? "")) add(el.getAttribute("href"));
  });

  // The presenter and check pages load their own chunks: read them from their HTML.
  await Promise.all(
    ["/presenter", "/check"].map(async (page) => {
      try {
        const html = await (await fetch(page)).text();
        for (const m of html.matchAll(/(?:src|href)="(\/_next\/[^"]+)"/g)) add(m[1].replace(/&amp;/g, "&"));
      } catch {
        // offline or missing page: skip
      }
    }),
  );

  return [...set];
}

async function everythingCached(urls: string[]): Promise<boolean> {
  if (!("caches" in window)) return false;
  try {
    const cache = await caches.open(CACHE);
    for (const u of urls) {
      if (!(await cache.match(keyFor(u)))) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Ask the service worker to cache the list; resolves when it reports done. */
function warmViaWorker(
  worker: ServiceWorker,
  urls: string[],
  onProgress: (p: number) => void,
): Promise<void> {
  return new Promise((resolve) => {
    const id = `${Date.now().toString(36)}-${urls.length}`;
    const container = navigator.serviceWorker;
    const finish = () => {
      clearTimeout(timer);
      container.removeEventListener("message", onMessage);
      resolve();
    };
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: string; done?: number; total?: number; id?: string } | null;
      if (!d || d.type !== "cached" || d.id !== id || !d.total) return;
      onProgress((d.done ?? 0) / d.total);
      if ((d.done ?? 0) >= d.total) finish();
    };
    const timer = setTimeout(finish, GIVE_UP_MS);
    container.addEventListener("message", onMessage);
    container.startMessages();
    worker.postMessage({ type: "cache-urls", urls, id });
  });
}

/** No service worker (e.g. plain http on a LAN IP): at least warm the HTTP cache. */
async function warmViaFetch(urls: string[], onProgress: (p: number) => void): Promise<void> {
  const queue = [...urls];
  let done = 0;
  const worker = async () => {
    while (queue.length) {
      const u = queue.shift();
      if (!u) break;
      try {
        await fetch(u, { credentials: "same-origin" });
      } catch {
        // keep going
      }
      done++;
      onProgress(done / urls.length);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
}

async function run(
  setPhase: (p: Phase) => void,
  setProgress: (p: number) => void,
  cancelled: () => boolean,
): Promise<void> {
  try {
    let active: ServiceWorker | null = null;
    if ("serviceWorker" in navigator) {
      try {
        await navigator.serviceWorker.register(`/sw.js?v=${VERSION}`);
        const reg = await navigator.serviceWorker.ready;
        active = reg.active;
      } catch {
        active = null;
      }
    }
    if (cancelled()) return;

    const urls = await collectUrls();
    if (cancelled()) return;
    if (active && (await everythingCached(urls))) {
      setPhase("done");
      return;
    }

    setProgress(0);
    setPhase("busy");
    const onProgress = (p: number) => {
      if (!cancelled()) setProgress(p);
    };
    if (active) await warmViaWorker(active, urls, onProgress);
    else await warmViaFetch(urls, onProgress);
    if (!cancelled()) {
      setProgress(1);
      setPhase("done");
    }
  } catch {
    if (!cancelled()) setPhase("done");
  }
}

export function Prefetcher() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    let stopped = false;
    const cancelled = () => stopped;
    const start = () => {
      void run(
        (p) => {
          setPhase(p);
          if (p === "busy") setShown(true);
        },
        setProgress,
        cancelled,
      );
    };
    const idle = typeof window.requestIdleCallback === "function";
    const handle = idle ? window.requestIdleCallback(start, { timeout: 2000 }) : window.setTimeout(start, 800);
    return () => {
      stopped = true;
      if (idle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, []);

  if (!shown) return null;

  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed right-[14px] bottom-[14px] z-40 transition-opacity duration-700"
      style={{ opacity: phase === "done" ? 0 : 1 }}
    >
      <svg width={22} height={22} viewBox="0 0 22 22">
        <circle cx={11} cy={11} r={r} fill="none" stroke="var(--line)" strokeWidth={2} />
        <circle
          cx={11}
          cy={11}
          r={r}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          transform="rotate(-90 11 11)"
          style={{ transition: "stroke-dashoffset 0.3s ease-out" }}
        />
        <circle cx={11} cy={11} r={3} fill="var(--ink)" />
      </svg>
    </div>
  );
}
