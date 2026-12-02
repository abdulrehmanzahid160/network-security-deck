"use client";

import { Headline } from "@/components/visuals/Caption";
import type { SlideProps } from "@/lib/deck";
import { MapBackdrop } from "./shared";

/**
 * S17 — the calm map from S00; then the question, and the firewall on the
 * border draws itself in bold ink, brick by brick.
 */
export function S17Closing({ step, instant }: SlideProps) {
  const asked = step >= 1;
  return (
    <div className="absolute inset-0">
      <MapBackdrop instant={instant} firewall={asked ? "bold" : "none"} />

      <div className="absolute top-[96px] left-[96px] w-[1300px]">
        <Headline
          lines={["Who's guarding your", "network right now?"]}
          size={110}
          show={asked}
          instant={instant}
          delay={0.35}
        />
      </div>
    </div>
  );
}
