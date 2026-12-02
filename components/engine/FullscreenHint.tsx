"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { dur, ease } from "@/lib/motion";

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}

export function useIsFullscreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.fullscreenElement !== null,
    () => false,
  );
}

/** A small key cap, drawn like the rest of the deck. */
export function KeyCap({ children }: { children: string }) {
  return (
    <span className="inline-flex h-[46px] min-w-[46px] items-center justify-center rounded-[8px] border-[3px] border-ink px-2 pb-[2px] font-semibold text-ink">
      {children}
    </span>
  );
}

/** §6.12: on slide 0 only, until fullscreen is active. */
export function FullscreenHint({ show }: { show: boolean }) {
  const fullscreen = useIsFullscreen();
  return (
    <AnimatePresence>
      {show && !fullscreen && (
        <motion.div
          className="pointer-events-none absolute right-[96px] bottom-[64px] flex items-center gap-[14px] font-mono text-[28px] text-ink-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.8, duration: dur.base, ease: ease.out } }}
          exit={{ opacity: 0, transition: { duration: dur.fast, ease: ease.in } }}
        >
          Press <KeyCap>F</KeyCap> for fullscreen
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Feedback while typing G + digits. Discreet, bottom-right. */
export function JumpIndicator({ jump }: { jump: string | null }) {
  return (
    <AnimatePresence>
      {jump !== null && (
        <motion.div
          className="pointer-events-none absolute right-[96px] bottom-[24px] font-mono text-[28px] text-ink-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          go to slide <span className="text-ink">{jump}</span>
          <span className="text-ink">_</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
