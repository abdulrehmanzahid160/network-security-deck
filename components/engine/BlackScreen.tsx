"use client";

import { AnimatePresence, motion } from "motion/react";
import { dur, ease } from "@/lib/motion";
import type { Blank } from "./controller";

/** B / "." → pure ink. W → pure paper. Any click or "next" brings the slide back. */
export function BlackScreen({ blank, onDismiss }: { blank: Blank; onDismiss: () => void }) {
  return (
    <AnimatePresence>
      {blank !== "none" && (
        <motion.div
          key={blank}
          aria-hidden
          className="fixed inset-0 z-50"
          style={{ background: blank === "black" ? "var(--ink)" : "var(--paper)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: dur.fast, ease: ease.inOut }}
          onClick={onDismiss}
        />
      )}
    </AnimatePresence>
  );
}
