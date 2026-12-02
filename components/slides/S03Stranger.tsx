"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";
import { Headline } from "@/components/visuals/Caption";
import type { SlideProps } from "@/lib/deck";
import { dur, ease, tr } from "@/lib/motion";

const FROM = 5000;
const TO = 10000;
const MARKS = 80; // tally marks for 10,000 (each mark = 125 knocks)

/** S03 — "If a stranger tried your door 10,000 times a second…" + a counter and tally. */
export function S03Stranger({ step, instant }: SlideProps) {
  const on = step >= 1;
  const value = useMotionValue(on && instant ? TO : FROM);

  useEffect(() => {
    if (!on) {
      value.set(FROM);
      return;
    }
    if (instant) {
      value.set(TO);
      return;
    }
    const c = animate(value, TO, { duration: dur.slow, delay: 0.25, ease: ease.out });
    return () => c.stop();
  }, [on, instant, value]);

  const text = useTransform(value, (v) => Math.round(v).toLocaleString("en-US"));

  return (
    <div className="absolute inset-0">
      <div className="absolute top-[96px] left-[96px]">
        <Headline
          lines={["If a stranger tried your door", "10,000 times a second,", "what would you do?"]}
          size={104}
          instant={instant}
        />
      </div>

      <motion.div
        className="absolute top-[590px] left-[96px] flex items-baseline gap-[28px]"
        initial={instant ? false : { opacity: 0, y: 16 }}
        animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        transition={tr(instant, { duration: dur.fast, ease: ease.out })}
      >
        <motion.span className="w-[640px] text-right font-mono text-[156px] leading-none font-semibold tabular-nums">
          {text}
        </motion.span>
        <span className="font-mono text-[56px] font-semibold">/ second</span>
      </motion.div>

      <motion.svg
        className="absolute top-[810px] left-[96px]"
        width={1728}
        height={110}
        viewBox="0 0 1728 110"
        aria-hidden
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: on ? 1 : 0 }}
        transition={tr(instant, { duration: dur.fast })}
      >
        <Tally value={value} />
      </motion.svg>
    </div>
  );
}

/** Orange tally marks, four uprights and a slash per group, filling with the counter. */
function Tally({ value }: { value: MotionValue<number> }) {
  return (
    <g>
      {Array.from({ length: MARKS }, (_, i) => (
        <TallyMark key={i} i={i} value={value} />
      ))}
    </g>
  );
}

function TallyMark({ i, value }: { i: number; value: MotionValue<number> }) {
  const group = Math.floor(i / 5);
  const k = i % 5;
  const gx = group * 108;
  const opacity = useTransform(value, (v) => (i < Math.round((v / TO) * MARKS) ? 1 : 0.12));
  const tilt = ((i * 37) % 7) - 3; // a little hand wobble, fixed per mark
  const d =
    k < 4
      ? `M${gx + 10 + k * 18} ${22 + (tilt % 3)} L${gx + 12 + k * 18 + tilt * 0.4} ${92}`
      : `M${gx - 2} ${78} L${gx + 78} ${34}`;
  return (
    <motion.path
      d={d}
      stroke="var(--attack)"
      strokeWidth={6}
      strokeLinecap="round"
      fill="none"
      style={{ opacity }}
    />
  );
}
