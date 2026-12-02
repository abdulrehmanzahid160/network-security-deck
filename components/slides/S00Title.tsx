"use client";

import { motion } from "motion/react";
import { useSlide } from "@/components/engine/SlideContext";
import { Flow } from "@/components/visuals/Flow";
import { NetworkMap } from "@/components/visuals/NetworkMap";
import { Headline } from "@/components/visuals/Caption";
import type { SlideProps } from "@/lib/deck";
import { dur, ease, tr } from "@/lib/motion";
import { calmFlow, CALM_PERIOD } from "@/lib/packets";

export const CREDITS: [string, string][] = [
  ["Abdul Rehman", "F25607113"],
  ["Abid Hussain", "F25607121"],
  ["Information Security", "Sir Murtaza Mehdi"],
  ["National University of Technology", ""],
];

export function Credits({ instant, delay = 0 }: { instant: boolean; delay?: number }) {
  return (
    <div className="font-mono text-[30px] leading-[38px]">
      {CREDITS.map(([value, label], i) => (
        <motion.div
          key={value}
          initial={instant ? false : { opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={tr(instant, { duration: dur.base, delay: delay + i * 0.1, ease: ease.out })}
        >
          <span className="text-ink">{value}</span>
          {label && <span className="text-ink-2"> · {label}</span>}
        </motion.div>
      ))}
    </div>
  );
}

/** S00 — the map at rest, calm traffic, the title and who we are. */
export function S00Title({ instant }: SlideProps) {
  const { preview } = useSlide();
  return (
    <div className="absolute inset-0">
      <svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080" aria-hidden>
        <NetworkMap instant={instant} delay={0.3}>
          <Flow items={calmFlow} period={CALM_PERIOD} running={!preview} />
        </NetworkMap>
      </svg>

      <div className="absolute top-[96px] left-[96px]">
        <Headline lines={["Network Security", "& Firewalls"]} size={120} instant={instant} />
      </div>

      <div className="absolute bottom-[96px] left-[96px]">
        <Credits instant={instant} delay={0.9} />
      </div>
    </div>
  );
}
