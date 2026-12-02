"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, type ReactNode } from "react";
import type { Route } from "@/lib/geometry";
import { ease as eases } from "@/lib/motion";

/**
 * Moves its children ALONG a route (§9). `to` are distances along the route
 * (keyframes); `fade` optional opacity keyframes; `times` 0–1 like Motion.
 * When `instant`, it sits on the last keyframe with no movement.
 * Re-runs whenever the keyframes change (i.e. on a new step).
 */
export function Mover({
  route,
  to,
  fade,
  times,
  duration,
  delay = 0,
  instant,
  ease = "inOut",
  children,
}: {
  route: Route;
  to: number[];
  fade?: number[];
  times?: number[];
  duration: number;
  delay?: number;
  instant: boolean;
  ease?: "inOut" | "out" | "linear";
  children: ReactNode;
}) {
  const last = to[to.length - 1];
  const d = useMotionValue(instant ? last : to[0]);
  const o = useMotionValue(fade ? (instant ? fade[fade.length - 1] : fade[0]) : 1);
  const sig = JSON.stringify({ to, fade, times, duration, delay, ease });

  useEffect(() => {
    const p = JSON.parse(sig) as {
      to: number[];
      fade?: number[];
      times?: number[];
      duration: number;
      delay: number;
      ease: "inOut" | "out" | "linear";
    };
    if (instant) {
      d.set(p.to[p.to.length - 1]);
      o.set(p.fade ? p.fade[p.fade.length - 1] : 1);
      return;
    }
    const e = p.ease === "linear" ? "linear" : eases[p.ease];
    const a = animate(d, p.to, { duration: p.duration, delay: p.delay, times: p.times, ease: e });
    const b = p.fade ? animate(o, p.fade, { duration: p.duration, delay: p.delay, times: p.times }) : null;
    return () => {
      a.stop();
      b?.stop();
    };
  }, [sig, instant, d, o]);

  const x = useTransform(d, (v) => route.at(v)[0]);
  const y = useTransform(d, (v) => route.at(v)[1]);
  return <motion.g style={{ x, y, opacity: o }}>{children}</motion.g>;
}
