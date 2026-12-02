"use client";

import { Headline } from "@/components/visuals/Caption";
import type { SlideProps } from "@/lib/deck";
import { Credits } from "./S00Title";
import { MapBackdrop } from "./shared";

/** S18 — "Questions?", who we are, and the map still quietly working behind. */
export function S18Thanks({ instant }: SlideProps) {
  return (
    <div className="absolute inset-0">
      <MapBackdrop instant={instant} opacity={0.5} firewall="up" />

      <div className="absolute top-[96px] left-[96px]">
        <Headline lines={["Questions?"]} size={120} instant={instant} />
      </div>

      {/* bottom-left, below the internet nodes (they end at y ≈ 800) */}
      <div className="absolute bottom-[96px] left-[96px]">
        <Credits instant={instant} delay={0.5} />
      </div>
    </div>
  );
}
