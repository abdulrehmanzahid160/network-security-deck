"use client";

import { motion } from "motion/react";
import { dur, ease, tr } from "@/lib/motion";

/**
 * Hand-drawn marks: tick (allowed), cross (blocked), ink circle and ink
 * underline (emphasis). Drawn with pathLength, slightly irregular on purpose.
 */

type MarkProps = {
  x: number;
  y: number;
  show?: boolean;
  instant?: boolean;
  delay?: number;
  size?: number;
};

function Stroke({
  d,
  color,
  w,
  show,
  instant,
  delay,
  duration,
}: {
  d: string;
  color: string;
  w: number;
  show: boolean;
  instant: boolean;
  delay: number;
  duration: number;
}) {
  return (
    <motion.path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={instant ? false : { pathLength: 0, opacity: 0 }}
      animate={show ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
      transition={tr(instant, {
        pathLength: { duration, delay: show ? delay : 0, ease: ease.out },
        opacity: { duration: show ? 0.05 : 0.25, delay: show ? delay : 0 },
      })}
    />
  );
}

export function Tick({ x, y, show = true, instant = false, delay = 0, size = 1 }: MarkProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <Stroke
        d="M-21 1 C-16 5 -11 10 -6 16 C1 4 9 -8 22 -20"
        color="var(--safe)"
        w={7}
        show={show}
        instant={instant}
        delay={delay}
        duration={0.32}
      />
    </g>
  );
}

export function Cross({ x, y, show = true, instant = false, delay = 0, size = 1 }: MarkProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <Stroke
        d="M-17 -18 C-7 -7 3 4 18 18"
        color="var(--attack)"
        w={7}
        show={show}
        instant={instant}
        delay={delay}
        duration={0.2}
      />
      <Stroke
        d="M17 -17 C7 -6 -4 5 -17 17"
        color="var(--attack)"
        w={7}
        show={show}
        instant={instant}
        delay={delay + 0.14}
        duration={0.2}
      />
    </g>
  );
}

/** A small dash: "checked, no match". */
export function Dash({ x, y, show = true, instant = false, delay = 0 }: MarkProps) {
  return (
    <Stroke
      d={`M${x - 12} ${y} C${x - 4} ${y - 1} ${x + 4} ${y + 1} ${x + 12} ${y}`}
      color="var(--ink-2)"
      w={4}
      show={show}
      instant={instant}
      delay={delay}
      duration={0.2}
    />
  );
}

/** An irregular, slightly overlapping ink loop around a w×h box centred on (x, y). */
export function inkCirclePath(w: number, h: number, seed = 1): string {
  const rx = w / 2 + 18;
  const ry = h / 2 + 14;
  const pts: string[] = [];
  const steps = 56;
  const start = -1.9 + seed * 0.13;
  const sweep = Math.PI * 2 + 0.42;
  for (let i = 0; i <= steps; i++) {
    const a = start + (sweep * i) / steps;
    const wobble = 1 + 0.035 * Math.sin(3 * a + seed) + 0.02 * Math.sin(5 * a + 2 * seed);
    const drift = 1 + (0.05 * i) / steps; // the pen doesn't land where it started
    const px = Math.cos(a) * rx * wobble * drift;
    const py = Math.sin(a) * ry * wobble * (2 - drift);
    pts.push(`${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  return pts.join(" ");
}

export function InkCircle({
  x,
  y,
  w,
  h,
  show = true,
  instant = false,
  delay = 0,
  seed = 1,
}: MarkProps & { w: number; h: number; seed?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Stroke
        d={inkCirclePath(w, h, seed)}
        color="var(--ink)"
        w={4}
        show={show}
        instant={instant}
        delay={delay}
        duration={dur.base}
      />
    </g>
  );
}

export function InkUnderline({
  x,
  y,
  w,
  show = true,
  instant = false,
  delay = 0,
}: MarkProps & { w: number }) {
  const d = `M${x} ${y + 2} C${x + w * 0.3} ${y - 5} ${x + w * 0.62} ${y + 6} ${x + w} ${y - 1} C${x + w * 0.7} ${y + 4} ${x + w * 0.45} ${y + 6} ${x + w * 0.28} ${y + 9}`;
  return (
    <Stroke d={d} color="var(--ink)" w={5} show={show} instant={instant} delay={delay} duration={dur.base} />
  );
}
