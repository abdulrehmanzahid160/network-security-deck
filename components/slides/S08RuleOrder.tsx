"use client";

import type { SlideProps } from "@/lib/deck";
import { RULES, RuleStage } from "./S07RuleCheck";

// Row 3 ("DENY all") moved to the top; the other two shift down.
const REORDERED = [RULES[2], RULES[0], RULES[1]];

/** S08 — same rules, wrong order: the catch-all deny now blocks the website. */
export function S08RuleOrder({ step, instant }: SlideProps) {
  return (
    <RuleStage
      step={step}
      instant={instant}
      rules={step >= 1 ? REORDERED : RULES}
      shot={step >= 2 ? { kind: "good", tag: "TCP:443", visit: [0], allowed: false } : null}
      caption={step >= 2 ? "Same rules, wrong order, broken website." : null}
    />
  );
}
