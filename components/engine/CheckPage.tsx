"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { deck } from "@/lib/deck";

/**
 * §6.11 Class PC check. Open it on the classroom PC a few days before the talk.
 * Everything is feature-detected and read on the client only; the server
 * render shows "checking…" so hydration always matches.
 */

type Status = "ok" | "problem" | "pending" | "info";

// ── client-only reads through useSyncExternalStore ──────────────────────────

const noop = () => () => {};

function useMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

function subscribeResize(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

/** "w×h×dpr" as a string so the snapshot is stable between calls. */
function useWindowSize(): { w: number; h: number; dpr: number } | null {
  const snap = useSyncExternalStore(
    subscribeResize,
    () => `${window.innerWidth}x${window.innerHeight}x${window.devicePixelRatio || 1}`,
    () => "",
  );
  if (!snap) return null;
  const [w, h, dpr] = snap.split("x").map(Number);
  return { w, h, dpr };
}

function subscribeFullscreen(cb: () => void) {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
}

function useFullscreenActive(): boolean {
  return useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null,
    () => false,
  );
}

// ── detection helpers ──────────────────────────────────────────────────────

type BrowserInfo = { name: string; version: string; major: number; os: string; supported: boolean };

function detectBrowser(): BrowserInfo {
  const ua = navigator.userAgent;
  let name = "Unknown browser";
  let version = "";
  const tests: [string, RegExp][] = [
    ["Edge", /Edg\/([\d.]+)/],
    ["Firefox", /Firefox\/([\d.]+)/],
    ["Chrome", /Chrome\/([\d.]+)/],
    ["Safari", /Version\/([\d.]+).*Safari/],
  ];
  for (const [n, re] of tests) {
    const m = re.exec(ua);
    if (m) {
      name = n;
      version = m[1];
      break;
    }
  }
  const major = Number.parseInt(version, 10) || 0;

  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  let os = uaData?.platform || "";
  if (!os) {
    if (/Windows NT/.test(ua)) os = "Windows";
    else if (/iPhone|iPad/.test(ua)) os = "iOS";
    else if (/Mac OS X/.test(ua)) os = "macOS";
    else if (/Android/.test(ua)) os = "Android";
    else if (/Linux/.test(ua)) os = "Linux";
    else os = "Unknown OS";
  }

  const minimum: Record<string, number> = { Edge: 110, Chrome: 110, Firefox: 115, Safari: 16 };
  const supported = name in minimum && major >= minimum[name];
  return { name, version, major, os, supported };
}

async function countCachedFiles(): Promise<number> {
  if (typeof caches === "undefined") return 0;
  const names = await caches.keys();
  const counts = await Promise.all(
    names.map((n) =>
      caches
        .open(n)
        .then((c) => c.keys())
        .then((r) => r.length)
        .catch(() => 0),
    ),
  );
  return counts.reduce((a, b) => a + b, 0);
}

type SwInfo = { registered: boolean; files: number; supported: boolean };

async function readServiceWorker(): Promise<SwInfo> {
  const supported = typeof navigator !== "undefined" && "serviceWorker" in navigator;
  let registered = false;
  if (supported) {
    try {
      registered = (await navigator.serviceWorker.getRegistration()) !== undefined;
    } catch {
      registered = false;
    }
  }
  let files = 0;
  try {
    files = await countCachedFiles();
  } catch {
    files = 0;
  }
  return { registered, files, supported };
}

/** Every deck page plus the same-origin scripts, styles and fonts this page loaded. */
function deckAssetUrls(): string[] {
  const urls = new Set<string>();
  for (let i = 0; i < deck.length; i++) urls.add(`/${i}`);
  urls.add("/presenter");
  try {
    for (const entry of performance.getEntriesByType("resource")) {
      const u = new URL(entry.name, location.href);
      if (u.origin !== location.origin) continue;
      if (/\.(js|css|woff2?)$/.test(u.pathname)) urls.add(u.pathname + u.search);
    }
  } catch {
    // performance API unavailable: pages only
  }
  return [...urls];
}

type Download = { bytes: number; seconds: number; files: number; failed: number };

async function measureDownload(): Promise<Download> {
  const urls = deckAssetUrls();
  const start = performance.now();
  let bytes = 0;
  let failed = 0;
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const url = urls[next++];
      try {
        const res = await fetch(url, { cache: "reload" });
        if (!res.ok) {
          failed++;
          continue;
        }
        bytes += (await res.arrayBuffer()).byteLength;
      } catch {
        failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return { bytes, seconds: (performance.now() - start) / 1000, files: urls.length, failed };
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// ── page ───────────────────────────────────────────────────────────────────

export function CheckPage() {
  const mounted = useMounted();
  const size = useWindowSize();
  const fullscreenActive = useFullscreenActive();

  const [sw, setSw] = useState<SwInfo | null>(null);
  const [fsTest, setFsTest] = useState<{ status: Status; text: string } | null>(null);
  const [download, setDownload] = useState<
    { state: "idle" } | { state: "running" } | { state: "done"; result: Download } | { state: "error"; message: string }
  >({ state: "idle" });

  useEffect(() => {
    let alive = true;
    readServiceWorker()
      .then((info) => {
        if (alive) setSw(info);
      })
      .catch(() => {
        if (alive) setSw({ registered: false, files: 0, supported: false });
      });
    return () => {
      alive = false;
    };
  }, []);

  const browser = mounted ? detectBrowser() : null;
  const fullscreenAvailable = mounted ? document.fullscreenEnabled === true : null;
  const broadcast = mounted ? typeof BroadcastChannel !== "undefined" : null;

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) {
        document
          .exitFullscreen()
          .then(() => setFsTest({ status: "ok", text: "Left fullscreen. Fullscreen works." }))
          .catch((e: unknown) => setFsTest({ status: "problem", text: `Could not leave fullscreen: ${String(e)}` }));
        return;
      }
      const req = document.documentElement.requestFullscreen?.();
      if (!req) {
        setFsTest({ status: "problem", text: "This browser has no fullscreen API." });
        return;
      }
      req
        .then(() => setFsTest({ status: "ok", text: "Fullscreen works. Press Esc or the button again to leave." }))
        .catch((e: unknown) => setFsTest({ status: "problem", text: `Fullscreen was refused: ${String(e)}` }));
    } catch (e) {
      setFsTest({ status: "problem", text: `Fullscreen failed: ${String(e)}` });
    }
  };

  const runDownload = () => {
    setDownload({ state: "running" });
    measureDownload()
      .then((result) => setDownload({ state: "done", result }))
      .catch((e: unknown) => setDownload({ state: "error", message: String(e) }));
  };

  const recheckSw = () => {
    setSw(null);
    readServiceWorker()
      .then(setSw)
      .catch(() => setSw({ registered: false, files: 0, supported: false }));
  };

  const scale = size ? Math.min(size.w / 1920, size.h / 1080) : 0;

  return (
    <main className="min-h-screen bg-paper px-8 py-10 text-ink sm:px-14">
      <div className="mx-auto max-w-[1100px]">
        <header className="border-b-[3px] border-ink pb-5">
          <div className="font-mono text-[20px] text-ink-2">/check · Network Security &amp; Firewalls</div>
          <h1 className="mt-1 text-[56px] leading-[1.05] font-bold tracking-[-0.01em]">Class PC check</h1>
          <p className="mt-3 text-[22px] text-ink-2">
            Open this on the classroom PC a few days before the talk, and again during the break.
          </p>
        </header>

        <div className="divide-y-2 divide-line">
          <Row
            label="Browser"
            status={browser ? (browser.supported ? "ok" : "problem") : "pending"}
            value={
              browser ? (
                <>
                  {browser.name} {browser.version}
                  <span className="text-ink-2"> · {browser.os}</span>
                  {!browser.supported && <Hint>Use a recent Chrome or Edge.</Hint>}
                </>
              ) : null
            }
          />

          <Row
            label="Screen and window"
            status={size ? (scale >= 0.6 ? "ok" : "problem") : "pending"}
            value={
              size ? (
                <>
                  screen {mounted ? `${screen.width}×${screen.height}` : ""}
                  <span className="text-ink-2"> · </span>window {size.w}×{size.h}
                  <span className="text-ink-2"> · </span>pixel ratio {size.dpr}
                  <span className="text-ink-2"> · </span>stage scale {scale.toFixed(2)}
                  {scale < 0.6 && <Hint>Text may be small. Press F11 or maximise the window.</Hint>}
                </>
              ) : null
            }
          />

          <Row
            label="Fullscreen"
            status={
              fullscreenAvailable === null
                ? "pending"
                : fsTest
                  ? fsTest.status
                  : fullscreenAvailable
                    ? "ok"
                    : "problem"
            }
            value={
              fullscreenAvailable === null ? null : (
                <>
                  {fullscreenAvailable ? "Fullscreen API available" : "Fullscreen API not available"}
                  {fullscreenActive && <span className="text-ink-2"> · active now</span>}
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Button onClick={toggleFullscreen}>{fullscreenActive ? "Leave fullscreen" : "Test fullscreen"}</Button>
                    {fsTest && <span className="text-[20px]">{fsTest.text}</span>}
                  </div>
                </>
              )
            }
          />

          <Row
            label="Presenter sync"
            status={broadcast === null ? "pending" : broadcast ? "ok" : "problem"}
            value={
              broadcast === null ? null : broadcast ? (
                "BroadcastChannel available"
              ) : (
                <>
                  BroadcastChannel not available
                  <Hint>The presenter view will not follow the main screen.</Hint>
                </>
              )
            }
          />

          <Row
            label="Offline cache"
            status={sw ? (sw.registered && sw.files > 0 ? "ok" : "problem") : "pending"}
            value={
              sw ? (
                <>
                  {sw.supported
                    ? sw.registered
                      ? "Service worker registered"
                      : "Service worker not registered"
                    : "Service workers not supported"}
                  <span className="text-ink-2"> · </span>
                  {sw.files} cached {sw.files === 1 ? "file" : "files"}
                  {sw.files === 0 && <Hint>Open the deck once while online, then check again.</Hint>}
                  <div className="mt-3">
                    <Button onClick={recheckSw}>Check again</Button>
                  </div>
                </>
              ) : null
            }
          />

          <Row
            label="Download time"
            status={
              download.state === "done"
                ? download.result.seconds < 15 && download.result.failed === 0
                  ? "ok"
                  : "problem"
                : download.state === "error"
                  ? "problem"
                  : download.state === "running"
                    ? "pending"
                    : "info"
            }
            value={
              <>
                {download.state === "idle" && <span className="text-ink-2">Fetches every slide and asset once.</span>}
                {download.state === "running" && <span className="text-ink-2">measuring…</span>}
                {download.state === "done" && (
                  <>
                    {mb(download.result.bytes)} in {download.result.seconds.toFixed(1)} s
                    <span className="text-ink-2">
                      {" "}
                      · {download.result.files} files
                      {download.result.failed > 0 && ` · ${download.result.failed} failed`}
                    </span>
                    {download.result.seconds >= 15 && <Hint>Slow network: open the deck early so it is cached.</Hint>}
                  </>
                )}
                {download.state === "error" && (
                  <>
                    Could not measure
                    <Hint>{download.message}</Hint>
                  </>
                )}
                <div className="mt-3">
                  <Button onClick={runDownload} disabled={!mounted || download.state === "running"}>
                    Measure download
                  </Button>
                </div>
              </>
            }
          />
        </div>

        <footer className="mt-2 border-t-[3px] border-ink pt-8">
          <Link
            href="/0"
            prefetch={false}
            className="inline-block rounded-[10px] bg-ink px-8 py-4 text-[32px] font-semibold text-paper hover:opacity-90"
          >
            Start presentation
          </Link>
          <p className="mt-5 font-mono text-[20px] text-ink-2">
            <Key>→</Key> next · <Key>←</Key> back · <Key>F</Key> fullscreen · <Key>B</Key> black ·{" "}
            <Key>P</Key> presenter view · <Key>S</Key> short mode
          </p>
        </footer>
      </div>
    </main>
  );
}

// ── pieces ─────────────────────────────────────────────────────────────────

function Row({ label, status, value }: { label: string; status: Status; value: ReactNode }) {
  return (
    <section className="grid grid-cols-[44px_minmax(0,220px)_minmax(0,1fr)_auto] items-start gap-x-5 py-5 text-[22px]">
      <span className="pt-[2px]">
        <Mark status={status} />
      </span>
      <span className="font-semibold">{label}</span>
      <div className="min-w-0 font-mono text-[20px] leading-snug break-words">
        {status === "pending" && value === null ? <span className="text-ink-2">checking…</span> : value}
      </div>
      <StatusWord status={status} />
    </section>
  );
}

function StatusWord({ status }: { status: Status }) {
  if (status === "ok") {
    return <span className="rounded-[8px] bg-safe-bg px-3 py-1 font-mono text-[20px] font-semibold text-ink">OK</span>;
  }
  if (status === "problem") {
    return (
      <span className="rounded-[8px] bg-atk-bg px-3 py-1 font-mono text-[20px] font-semibold text-ink">problem</span>
    );
  }
  return <span className="px-3 py-1 font-mono text-[20px] text-ink-2">{status === "pending" ? "…" : "—"}</span>;
}

function Mark({ status }: { status: Status }) {
  return (
    <svg width="32" height="32" viewBox="-24 -24 48 48" aria-hidden>
      {status === "ok" && (
        <path
          d="M-19 1 C-14 5 -10 10 -6 15 C1 4 8 -7 19 -18"
          fill="none"
          stroke="var(--safe)"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {status === "problem" && (
        <path
          d="M-15 -16 C-6 -6 3 4 16 16 M15 -15 C6 -5 -4 5 -15 15"
          fill="none"
          stroke="var(--attack)"
          strokeWidth={6}
          strokeLinecap="round"
        />
      )}
      {(status === "pending" || status === "info") && (
        <path d="M-12 0 H12" stroke="var(--ink-2)" strokeWidth={4} strokeLinecap="round" />
      )}
    </svg>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <div className="mt-1 font-sans text-[20px] text-ink-2">{children}</div>;
}

function Button({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-[8px] border-[3px] border-ink px-4 py-[6px] font-mono text-[20px] font-semibold hover:bg-fill disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Key({ children }: { children: ReactNode }) {
  return <span className="font-semibold text-ink">{children}</span>;
}
