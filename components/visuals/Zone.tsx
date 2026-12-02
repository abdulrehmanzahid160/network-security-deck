"use client";

import { motion } from "motion/react";
import { rectPath } from "@/lib/geometry";
import { dur, ease, tr } from "@/lib/motion";
import { Ink, useReveal } from "./ink";

/**
 * §5.5 Zone: a dashed rounded rectangle with a mono label sitting on its top
 * edge (the dashes break behind the label, like a drawing's callout).
 */
export function Zone({
  x,
  y,
  w,
  h,
  label,
  emphasis = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  emphasis?: boolean;
}) {
  const { show, instant, delay } = useReveal();
  const labelW = label.length * 17 + 28;
  return (
    <g>
      <Ink d={rectPath(x, y, w, h, 28)} dash="14 12" w={emphasis ? 4 : 3} color="var(--ink)" />
      <motion.g
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: show ? 1 : 0 }}
        transition={tr(instant, { duration: dur.base, delay: show ? delay + 0.2 : 0, ease: ease.out })}
      >
        <rect x={x + 26} y={y - 20} width={labelW} height={40} fill="var(--paper)" />
        <text x={x + 40} y={y + 10} className="font-mono" fontSize={28} fontWeight={600} fill="var(--ink)">
          {label}
        </text>
      </motion.g>
    </g>
  );
}
