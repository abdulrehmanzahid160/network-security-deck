"use client";

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import type { Route } from "@/lib/geometry";
import { Packet } from "./Packet";

/**
 * A deterministic clock in seconds since mount, driven by
 * requestAnimationFrame but never by Math.random: the same t always draws
 * the same picture. Paused clocks hold `at` (presenter previews, reduced motion).
 */
export function useClock(running = true, at = 0): MotionValue<number> {
  const t = useMotionValue(at);
  useAnimationFrame((time) => {
    if (running) t.set(at + time / 1000);
  });
  return t;
}

export type FlowItem = {
  route: Route;
  /** seconds (mod period) at which the packet leaves the start of its route */
  start: number;
  speed: number;
  kind?: "good" | "attack";
  tag?: string;
};

/** Looping traffic along cables (title, closing and thanks slides). */
export function Flow({
  items,
  period,
  running = true,
  at = 6,
}: {
  items: FlowItem[];
  period: number;
  running?: boolean;
  at?: number;
}) {
  const reduced = useReducedMotion();
  const clock = useClock(running && !reduced, at);
  return (
    <g>
      {items.map((item, i) => (
        <FlowPacket key={i} clock={clock} item={item} period={period} />
      ))}
    </g>
  );
}

const FADE = 0.4;

function FlowPacket({ clock, item, period }: { clock: MotionValue<number>; item: FlowItem; period: number }) {
  const travel = item.route.length / item.speed;
  const local = (t: number) => {
    const v = (t - item.start) % period;
    return v < 0 ? v + period : v;
  };
  const x = useTransform(clock, (t) => item.route.at(local(t) * item.speed)[0]);
  const y = useTransform(clock, (t) => item.route.at(local(t) * item.speed)[1]);
  const opacity = useTransform(clock, (t) => {
    const l = local(t);
    if (l > travel) return 0;
    return Math.max(0, Math.min(1, l / FADE, (travel - l) / FADE));
  });
  return (
    <motion.g style={{ x, y, opacity }}>
      <Packet kind={item.kind} tag={item.tag} />
    </motion.g>
  );
}
