"use client";

import { AnimatePresence, motion, type Variants } from "motion/react";
import { deck } from "@/lib/deck";
import { dur, ease } from "@/lib/motion";
import type { DeckState } from "./controller";
import { SlideContext } from "./SlideContext";

const variants: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: dur.fast, ease: ease.out } },
  exit: (cut: boolean) =>
    cut
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, transition: { duration: 0.25, ease: ease.in } },
};

/**
 * Renders the current slide. Two keys:
 *  - slide index → AnimatePresence cross-fades between slides (unless `cut`);
 *  - epoch       → plain remount, used to snap a running step to its end state.
 */
export function SlideView({ state }: { state: DeckState }) {
  const def = deck[state.slide];
  const Slide = def.Component;
  return (
    <AnimatePresence mode="wait" initial={false} custom={state.cut}>
      <motion.div
        key={state.slide}
        className="absolute inset-0"
        custom={state.cut}
        variants={variants}
        initial={state.cut ? false : "enter"}
        animate="center"
        exit="exit"
      >
        <SlideContext value={{ index: state.slide, def, preview: false }}>
          <Slide
            key={state.epoch}
            step={state.step}
            direction={state.direction}
            instant={state.instant}
          />
        </SlideContext>
      </motion.div>
    </AnimatePresence>
  );
}

/** A frozen render of one slide/step (presenter "next" preview). */
export function StaticSlide({ slide, step }: { slide: number; step: number }) {
  const def = deck[slide];
  const Slide = def.Component;
  return (
    <SlideContext value={{ index: slide, def, preview: true }}>
      <Slide key={`${slide}:${step}`} step={step} direction={1} instant />
    </SlideContext>
  );
}
