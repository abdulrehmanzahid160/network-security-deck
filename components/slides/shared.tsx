"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useSlide } from "@/components/engine/SlideContext";
import { Flow } from "@/components/visuals/Flow";
import { NetworkMap } from "@/components/visuals/NetworkMap";
import { dur, ease, tr } from "@/lib/motion";
import { calmFlow, CALM_PERIOD } from "@/lib/packets";

/** Full-stage SVG layer in 1920×1080 coordinates. */
export function Svg({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      className={`absolute inset-0 ${className}`}
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      aria-hidden
    >
      {children}
    </svg>
  );
}

/** The calm network map with its looping traffic, optionally faded back. */
export function MapBackdrop({
  instant,
  opacity = 1,
  delay = 0,
  firewall = "none",
  labels = true,
}: {
  instant: boolean;
  opacity?: number;
  delay?: number;
  firewall?: "none" | "up" | "bold";
  labels?: boolean;
}) {
  const { preview } = useSlide();
  return (
    <Svg>
      <motion.g
        initial={false}
        animate={{ opacity }}
        transition={tr(instant, { duration: dur.base, ease: ease.inOut })}
      >
        <NetworkMap instant={instant} delay={delay} firewall={firewall} labels={labels}>
          <Flow items={calmFlow} period={CALM_PERIOD} running={!preview} />
        </NetworkMap>
      </motion.g>
    </Svg>
  );
}
