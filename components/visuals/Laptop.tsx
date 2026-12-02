"use client";

import { motion } from "motion/react";
import { rectPath } from "@/lib/geometry";
import { dur, ease, tr } from "@/lib/motion";
import { Fill, Ink, Label, useReveal } from "./ink";

/**
 * Laptop, origin at the hinge centre. Screen 124×86 above, keyboard base below.
 * `compromised` turns the screen orange-tinted with a "!" (§5.5).
 */
export function Laptop({
  x,
  y,
  compromised = false,
  label,
  scale = 1,
}: {
  x: number;
  y: number;
  compromised?: boolean;
  label?: string;
  scale?: number;
}) {
  const { instant } = useReveal();
  const t = tr(instant, { duration: dur.fast, ease: ease.out });
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Fill d={rectPath(-62, -88, 124, 88, 9)} fill="var(--paper)" />
      <motion.path
        d={rectPath(-53, -79, 106, 68, 4)}
        initial={false}
        animate={{ fill: compromised ? "var(--atk-bg)" : "var(--fill)" }}
        transition={t}
      />
      <Ink d={rectPath(-62, -88, 124, 88, 9)} />
      <Ink d={rectPath(-53, -79, 106, 68, 4)} w={2} order={1} />
      <motion.g initial={false} animate={{ opacity: compromised ? 0 : 1 }} transition={t}>
        <Ink d="M-40 -62 H24 M-40 -48 H8 M-40 -34 H30" w={2} order={2} color="var(--ink-2)" />
      </motion.g>
      <motion.g initial={false} animate={{ opacity: compromised ? 1 : 0 }} transition={t}>
        <path d="M0 -66 V-38" stroke="var(--attack)" strokeWidth={6} strokeLinecap="round" />
        <circle cx={0} cy={-26} r={4} fill="var(--attack)" />
      </motion.g>
      <Fill d="M-62 0 H62 L78 16 H-78 Z" />
      <Ink d="M-62 0 H62 L78 16 H-78 Z" order={2} />
      <Ink d="M-16 8 H16" w={2} order={3} />
      {label && (
        <Label x={0} y={56}>
          {label}
        </Label>
      )}
    </g>
  );
}
