"use client";

import { motion } from "motion/react";
import { deck, type Speaker } from "@/lib/deck";
import { dur, ease, tr } from "@/lib/motion";
import { visibleIndexes } from "@/lib/nav";

type Seg = { i: number; x: number; w: number; speaker: Speaker };

const W = 1920;
const GAP = 2;

/**
 * §6.6: a 6 px ruler along the bottom edge. Each slide is a segment whose
 * width is its planned talking time; Abdul's part in ink, Abid's in ink-2,
 * shared slides carry both. What is still ahead is faded. A small notch
 * marks where we are. No numbers.
 */
export function ProgressBar({
  slide,
  step,
  short,
  instant,
}: {
  slide: number;
  step: number;
  short: boolean;
  instant: boolean;
}) {
  const segs = layoutSegments(visibleIndexes(deck, short, slide));
  const cur = segs.find((s) => s.i === slide) ?? segs[0];
  const at = cur.x + cur.w * (step / deck[slide].steps);
  const notch = Math.min(W - 8, Math.max(8, at)); // keep the whole notch on screen
  const t = tr(instant, { duration: dur.base, ease: ease.inOut });

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[6px]" aria-hidden>
      <div className="absolute inset-0 opacity-30">
        <Segments segs={segs} />
      </div>
      <motion.div
        className="absolute inset-y-0 left-0 overflow-hidden"
        initial={false}
        animate={{ width: at }}
        transition={t}
      >
        <div className="absolute inset-y-0 left-0" style={{ width: W }}>
          <Segments segs={segs} />
        </div>
      </motion.div>
      <motion.svg
        className="absolute -top-[12px] left-0 overflow-visible"
        width="16"
        height="10"
        viewBox="0 0 16 10"
        initial={false}
        animate={{ x: notch - 8 }}
        transition={t}
      >
        <path d="M1.5 1.5 H14.5 L8 8.5 Z" fill="var(--ink)" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
      </motion.svg>
    </div>
  );
}

/** Lay slides out left to right, each as wide as its planned minutes. */
function layoutSegments(visible: number[]): Seg[] {
  const total = visible.reduce((sum, i) => sum + deck[i].minutes, 0);
  const segs: Seg[] = [];
  let acc = 0;
  for (const i of visible) {
    segs.push({ i, x: (acc / total) * W, w: (deck[i].minutes / total) * W, speaker: deck[i].speaker });
    acc += deck[i].minutes;
  }
  return segs;
}

function Segments({ segs }: { segs: Seg[] }) {
  return segs.map((s, n) => (
    <div
      key={s.i}
      className="absolute inset-y-0 flex flex-col"
      style={{ left: s.x, width: Math.max(1, s.w - (n < segs.length - 1 ? GAP : 0)) }}
    >
      {s.speaker === "Both" ? (
        <>
          <div className="flex-1 bg-ink" />
          <div className="flex-1 bg-ink-2" />
        </>
      ) : (
        <div className={`flex-1 ${s.speaker === "Abdul" ? "bg-ink" : "bg-ink-2"}`} />
      )}
    </div>
  ));
}
