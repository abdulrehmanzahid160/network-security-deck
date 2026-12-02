"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { deck } from "@/lib/deck";
import { nextPos, sectionIndex, visibleIndexes } from "@/lib/nav";
import { DeckProvider, useDeck } from "./DeckProvider";
import { SlideView, StaticSlide } from "./SlideView";
import { Stage } from "./Stage";
import { useKeyboard } from "./useKeyboard";

/** §6.5 Presenter view: rehearsal, or the laptop screen in a dual-screen setup. */
export function PresenterView() {
  return (
    <DeckProvider role="presenter" initialSlide={0}>
      <Presenter />
    </DeckProvider>
  );
}

// ── a shared 4 Hz clock ──────────────────────────────────────────────────

let clockNow = 0;
let clockTimer: ReturnType<typeof setInterval> | null = null;
const clockSubs = new Set<() => void>();

function subscribeClock(cb: () => void) {
  clockSubs.add(cb);
  if (!clockTimer) {
    clockNow = Date.now();
    clockTimer = setInterval(() => {
      clockNow = Date.now();
      for (const f of clockSubs) f();
    }, 250);
  }
  return () => {
    clockSubs.delete(cb);
    if (clockSubs.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function useNow(): number {
  return useSyncExternalStore(subscribeClock, () => clockNow, () => 0);
}

function fmt(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

type Timing = { start: number | null; sectionStart: number | null; section: number };
const NOT_STARTED: Timing = { start: null, sectionStart: null, section: -1 };

function Presenter() {
  const { controller, state } = useDeck();
  useKeyboard(controller);
  const now = useNow();
  const [timing, setTiming] = useState<Timing>(NOT_STARTED);

  // The timer starts on the first real step (not on the initial sync), and
  // the section timer restarts whenever the speaker changes.
  useEffect(() => {
    if (!controller) return;
    let last = controller.getState();
    return controller.subscribe(() => {
      const s = controller.getState();
      const moved = s.slide !== last.slide || s.step !== last.step;
      last = s;
      if (!moved) return;
      const section = sectionIndex(deck, s.slide, s.short);
      const t = Date.now();
      setTiming((prev) => {
        if (prev.start === null) {
          return s.cut ? prev : { start: t, sectionStart: t, section };
        }
        return section === prev.section ? prev : { ...prev, sectionStart: t, section };
      });
    });
  }, [controller]);

  const def = deck[state.slide];
  const visible = visibleIndexes(deck, state.short, state.slide);
  const sections = visible.map((i) => ({ i, section: sectionIndex(deck, i, state.short) }));
  const mySection = sectionIndex(deck, state.slide, state.short);

  const plannedTotal = visible.reduce((s, i) => s + deck[i].minutes * 60, 0);
  let plannedToHere = 0;
  for (const i of visible) {
    plannedToHere += deck[i].minutes * 60;
    if (i === state.slide) break;
  }
  const plannedSection = sections
    .filter((x) => x.section === mySection)
    .reduce((s, x) => s + deck[x.i].minutes * 60, 0);

  const started = timing.start !== null;
  const elapsed = started ? Math.max(0, (now - (timing.start ?? now)) / 1000) : 0;
  const sectionElapsed =
    started && timing.sectionStart !== null ? Math.max(0, (now - timing.sectionStart) / 1000) : 0;
  const delta = elapsed - plannedToHere;
  const over = started && delta > 0;

  const next = nextPos(deck, state, state.short);
  const nextDef = next ? deck[next.slide] : null;
  const lastStep = state.step === def.steps - 1;

  return (
    <div className="flex h-dvh flex-col gap-5 overflow-hidden bg-paper p-6 text-ink">
      {/* ── top bar ── */}
      <header className="flex flex-wrap items-end gap-x-10 gap-y-3 border-b-[3px] border-ink pb-4 font-mono">
        <Readout label="total">
          <span className={started ? "" : "text-ink-2"}>{fmt(elapsed)}</span>
          <span className="text-[18px] text-ink-2"> / {fmt(plannedTotal)}</span>
        </Readout>
        <Readout label={`section · ${def.speaker}`}>
          <span className={started ? "" : "text-ink-2"}>{fmt(sectionElapsed)}</span>
          <span className="text-[18px] text-ink-2"> / {fmt(plannedSection)}</span>
        </Readout>
        <Readout label="plan to end of this slide">
          {started ? (
            <span className="inline-flex items-center gap-3">
              <PaceMark over={over} />
              <span>
                {fmt(plannedToHere)}
                <span className="text-[18px] text-ink-2">
                  {" "}
                  · {over ? `over by ${fmt(delta)}` : `on time, ${fmt(-delta)} spare`}
                </span>
              </span>
            </span>
          ) : (
            <span className="text-ink-2">{fmt(plannedToHere)}</span>
          )}
        </Readout>
        <Readout label="position">
          slide {pad2(state.slide)}
          <span className="text-ink-2"> / {pad2(deck.length - 1)}</span>
          <span className="text-[18px] text-ink-2">
            {"  "}step {state.step + 1} / {def.steps}
          </span>
        </Readout>
        <div className="ml-auto flex items-center gap-3 text-[16px]">
          {state.short && <span className="rounded-[6px] border-2 border-ink px-2 py-1">short mode</span>}
          {started ? (
            <button
              className="rounded-[6px] border-2 border-ink px-3 py-1 hover:bg-fill"
              onClick={() => setTiming(NOT_STARTED)}
            >
              reset timer
            </button>
          ) : (
            <span className="text-ink-2">timer starts on the first step</span>
          )}
        </div>
      </header>

      {/* ── body ── */}
      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] gap-6">
        <section className="flex min-h-0 flex-col gap-2">
          <PaneLabel>
            now · <span className="text-ink">{def.title}</span>
            {!def.core && <span> · optional</span>}
          </PaneLabel>
          <div className="relative aspect-video w-full overflow-hidden rounded-[6px] border-[3px] border-ink">
            <Stage fit="container" onAdvance={() => controller?.next()}>
              <SlideView state={state} />
            </Stage>
            {state.blank !== "none" && (
              <div className="pointer-events-none absolute top-3 right-3 rounded-[6px] bg-ink px-3 py-1 font-mono text-[16px] text-paper">
                audience screen: {state.blank}
              </div>
            )}
            {state.jump !== null && (
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-[6px] bg-ink px-3 py-1 font-mono text-[16px] text-paper">
                go to slide {state.jump}_
              </div>
            )}
          </div>
          <p className="font-mono text-[15px] text-ink-2">
            <KeyHint k="→" /> next · <KeyHint k="←" /> back · <KeyHint k="B" /> black ·{" "}
            <KeyHint k="W" /> white · <KeyHint k="S" /> short mode · <KeyHint k="G" /> + number + ↵ jump
          </p>
        </section>

        <aside className="flex min-h-0 flex-col gap-5">
          <div className="flex flex-col gap-2">
            <PaneLabel>
              {next ? (
                next.slide === state.slide ? (
                  <>next · step {next.step + 1}</>
                ) : (
                  <>
                    next slide · <span className="text-ink">{nextDef!.title}</span>
                  </>
                )
              ) : (
                <>end of deck</>
              )}
            </PaneLabel>
            <div className="relative aspect-video w-full overflow-hidden rounded-[6px] border-2 border-line">
              {next && (
                <Stage fit="container">
                  <StaticSlide slide={next.slide} step={next.step} />
                </Stage>
              )}
            </div>
          </div>

          <div className="flex min-h-0 flex-col gap-4 overflow-auto">
            <div className="flex items-baseline gap-4">
              <span className="text-[64px] leading-none font-bold">{def.speaker}</span>
              {nextDef && nextDef.speaker !== def.speaker && (
                <span className="font-mono text-[18px] text-ink-2">then {nextDef.speaker}</span>
              )}
            </div>
            <ul className="flex flex-wrap gap-x-2 gap-y-2 font-mono text-[22px] leading-snug">
              {def.notes.map((n, k) => (
                <li key={k} className="rounded-[6px] bg-fill px-3 py-1">
                  {n}
                </li>
              ))}
            </ul>
            {def.handoff && (
              <p
                className={`border-l-[6px] pl-4 text-[26px] leading-snug font-semibold ${
                  lastStep ? "border-ink text-ink" : "border-line text-ink-2"
                }`}
              >
                {def.handoff}
              </p>
            )}
            {def.autoplay && (
              <p className="font-mono text-[16px] text-ink-2">
                plays by itself · <KeyHint k="R" /> restarts it
              </p>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}

function Readout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <span className="text-[13px] tracking-[0.08em] text-ink-2 uppercase">{label}</span>
      <span className="flex h-[42px] items-center text-[30px] font-semibold whitespace-pre tabular-nums">
        {children}
      </span>
    </div>
  );
}

function PaneLabel({ children }: { children: ReactNode }) {
  return <div className="truncate font-mono text-[15px] text-ink-2">{children}</div>;
}

function KeyHint({ k }: { k: string }) {
  return <span className="font-semibold text-ink">{k}</span>;
}

/** Never colour alone: a tick when on time, a cross when over. */
function PaceMark({ over }: { over: boolean }) {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-label={over ? "over time" : "on time"}>
      {over ? (
        <path
          d="M6 6 L20 20 M20 6 L6 20"
          stroke="var(--attack)"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          d="M5 14 L11 19.5 L21 6.5"
          stroke="var(--safe)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </svg>
  );
}
