"use client";

import { motion, type SVGMotionProps } from "motion/react";
import { createContext, use, type ReactNode } from "react";
import { dur, ease, tr } from "@/lib/motion";

/**
 * Drawing context. Wrap any part of a drawing in <Reveal> and every <Ink>
 * inside draws itself (pathLength 0 → 1) and every <Fill> fades in after it.
 * Outside a <Reveal>, drawings are simply shown (used by /kit and previews).
 */
type RevealState = { show: boolean; instant: boolean; delay: number; duration: number };

const RevealContext = createContext<RevealState>({
  show: true,
  instant: true,
  delay: 0,
  duration: dur.draw,
});

export function Reveal({
  show = true,
  instant = false,
  delay = 0,
  duration = dur.draw,
  children,
}: {
  show?: boolean;
  instant?: boolean;
  delay?: number;
  duration?: number;
  children: ReactNode;
}) {
  return <RevealContext value={{ show, instant, delay, duration }}>{children}</RevealContext>;
}

export function useReveal(): RevealState {
  return use(RevealContext);
}

type InkProps = {
  d: string;
  w?: number;
  color?: string;
  /** dashed lines fade instead of drawing (dash arrays fight pathLength) */
  dash?: string;
  /** small extra delay, so parts of one device draw in sequence */
  order?: number;
  opacity?: number;
} & Omit<SVGMotionProps<SVGPathElement>, "d" | "initial" | "animate" | "transition">;

/** An ink stroke that draws itself in. 3 px, round caps and joins (§5.5). */
export function Ink({ d, w = 3, color = "var(--ink)", dash, order = 0, opacity = 1, ...rest }: InkProps) {
  const { show, instant, delay, duration } = useReveal();
  const wait = delay + order * 0.06;
  const common = {
    d,
    fill: "none",
    stroke: color,
    strokeWidth: w,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  if (dash) {
    return (
      <motion.path
        {...common}
        {...rest}
        strokeDasharray={dash}
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: show ? opacity : 0 }}
        transition={tr(instant, { duration: duration * 0.8, delay: wait, ease: ease.out })}
      />
    );
  }

  return (
    <motion.path
      {...common}
      {...rest}
      initial={instant ? false : { pathLength: 0, opacity: 0 }}
      animate={show ? { pathLength: 1, opacity } : { pathLength: 0, opacity: 0 }}
      transition={tr(instant, {
        pathLength: { duration, delay: wait, ease: ease.inOut },
        opacity: { duration: 0.05, delay: show ? wait : wait + duration },
      })}
    />
  );
}

/** A filled shape that fades in once the ink around it is mostly drawn. */
export function Fill({
  d,
  fill = "var(--fill)",
  order = 0,
  opacity = 1,
}: {
  d: string;
  fill?: string;
  order?: number;
  opacity?: number;
}) {
  const { show, instant, delay, duration } = useReveal();
  return (
    <motion.path
      d={d}
      fill={fill}
      stroke="none"
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: show ? opacity : 0 }}
      transition={tr(instant, {
        duration: dur.fast,
        delay: show ? delay + order * 0.06 + duration * 0.55 : 0,
        ease: ease.out,
      })}
    />
  );
}

/** Mono label used inside diagrams (§5.3): Plex Mono 600, 28–32 px. */
export function Label({
  x,
  y,
  children,
  size = 28,
  anchor = "middle",
  color = "var(--ink)",
  weight = 600,
  order = 0,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  anchor?: "start" | "middle" | "end";
  color?: string;
  weight?: number;
  order?: number;
}) {
  const { show, instant, delay, duration } = useReveal();
  return (
    <motion.text
      x={x}
      y={y}
      textAnchor={anchor}
      className="font-mono"
      fontSize={size}
      fontWeight={weight}
      fill={color}
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: show ? 1 : 0 }}
      transition={tr(instant, {
        duration: dur.base,
        delay: show ? delay + order * 0.06 + duration * 0.6 : 0,
        ease: ease.out,
      })}
    >
      {children}
    </motion.text>
  );
}
