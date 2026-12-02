import type { Transition } from "motion/react";

/** §5.4 motion tokens. Seconds. */
export const dur = { fast: 0.35, base: 0.6, slow: 1.2, draw: 0.9 } as const;

export const ease = {
  out: [0.16, 1, 0.3, 1], // arrivals
  inOut: [0.65, 0, 0.35, 1], // moves, camera
  in: [0.7, 0, 0.84, 0], // exits
} as const;

export const packetSpeed = 520; // px per second along a cable
export const wordStagger = 0.08; // s between words when a line types in

/**
 * Every slide transition goes through this: when `instant` is true (arrived by
 * URL, refresh, jump, or "next" pressed mid-animation) the end state is shown
 * with no movement at all.
 */
export function tr(instant: boolean, transition: Transition): Transition {
  return instant ? { duration: 0 } : transition;
}
