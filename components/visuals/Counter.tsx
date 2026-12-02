"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect } from "react";
import { dur, ease } from "@/lib/motion";

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/**
 * §5.5 Counter: a mono number counting between two values. It never starts
 * from 0: callers pass `from` at roughly half of `to`.
 */
export function Counter({
  from,
  to,
  run = true,
  instant = false,
  duration = dur.slow,
  delay = 0,
  className = "",
  format = fmt,
}: {
  from: number;
  to: number;
  run?: boolean;
  instant?: boolean;
  duration?: number;
  delay?: number;
  className?: string;
  format?: (n: number) => string;
}) {
  const value = useMotionValue(run && instant ? to : from);
  const text = useTransform(value, format);

  useEffect(() => {
    if (!run) {
      value.set(from);
      return;
    }
    if (instant) {
      value.set(to);
      return;
    }
    const controls = animate(value, to, { duration, delay, ease: ease.out });
    return () => controls.stop();
  }, [run, instant, from, to, duration, delay, value]);

  return <motion.span className={`font-mono tabular-nums ${className}`}>{text}</motion.span>;
}
