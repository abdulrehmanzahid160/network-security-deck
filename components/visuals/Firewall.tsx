"use client";

import { motion } from "motion/react";
import { rectPath } from "@/lib/geometry";
import { dur, ease, tr } from "@/lib/motion";
import { Label, useReveal } from "./ink";

/** Wall geometry, relative to the gate centre. */
export const WALL = {
  halfW: 36,
  top: -224,
  bottom: 224,
  row: 28,
  gateTop: -56,
  gateBottom: 56,
} as const;

type Brick = { x: number; w: number };

function rowBricks(k: number): Brick[] {
  const h = WALL.halfW;
  return k % 2 === 0
    ? [
        { x: -h, w: h },
        { x: 0, w: h },
      ]
    : [
        { x: -h, w: h / 2 },
        { x: -h / 2, w: h },
        { x: h / 2, w: h / 2 },
      ];
}

const ROWS = Array.from({ length: (WALL.bottom - WALL.top) / WALL.row }, (_, k) => ({
  k,
  y: WALL.top + k * WALL.row,
})).filter((r) => r.y + WALL.row <= WALL.gateTop || r.y >= WALL.gateBottom);

const RISE = 0.9; // §5.5: bricks stack up from the ground in 0.9 s

/**
 * §5.5 Firewall: ink-outlined bricks across the border with one gate.
 * Shown/hidden through the surrounding <Reveal> (`show` = standing): when it
 * appears it rises row by row from the ground. `gate` highlights the opening.
 */
export function Firewall({
  x,
  y,
  gate = false,
  bold = false,
  label,
}: {
  x: number;
  y: number;
  gate?: boolean;
  bold?: boolean;
  label?: string;
}) {
  const { show, instant, delay } = useReveal();
  const n = ROWS.length;
  const sw = bold ? 5 : 2.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.path
        d={rectPath(-WALL.halfW, WALL.gateTop, WALL.halfW * 2, WALL.gateBottom - WALL.gateTop, 2)}
        fill="var(--safe-bg)"
        initial={false}
        animate={{ opacity: show && gate ? 1 : 0 }}
        transition={tr(instant, { duration: dur.base, ease: ease.out })}
      />
      {ROWS.map((row, idx) => {
        const fromBottom = n - 1 - idx;
        return (
          <motion.g
            key={row.k}
            initial={instant ? false : { opacity: 0, y: -22 }}
            animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: -22 }}
            transition={tr(instant, {
              duration: 0.22,
              delay: show ? delay + (fromBottom / n) * (RISE - 0.22) : (idx / n) * 0.3,
              ease: ease.out,
            })}
          >
            {rowBricks(row.k).map((b) => (
              <path
                key={b.x}
                d={rectPath(b.x + 1.5, row.y + 1.5, b.w - 3, WALL.row - 3, 3)}
                fill={bold ? "var(--line)" : "var(--fill)"}
                stroke="var(--ink)"
                strokeWidth={sw}
                strokeLinejoin="round"
              />
            ))}
          </motion.g>
        );
      })}
      {/* lintel and sill frame the gate */}
      <motion.path
        d={`M${-WALL.halfW - 8} ${WALL.gateTop} H${WALL.halfW + 8} M${-WALL.halfW - 8} ${WALL.gateBottom} H${WALL.halfW + 8}`}
        stroke="var(--ink)"
        strokeWidth={bold ? 8 : 6}
        strokeLinecap="round"
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: show ? 1 : 0 }}
        transition={tr(instant, { duration: 0.2, delay: show ? delay + RISE * 0.55 : 0 })}
      />
      {label && (
        <Label x={0} y={WALL.top - 22}>
          {label}
        </Label>
      )}
    </g>
  );
}
