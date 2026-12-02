"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { useSlide } from "@/components/engine/SlideContext";
import { Headline } from "@/components/visuals/Caption";
import { useClock } from "@/components/visuals/Flow";
import { Fill, Ink, Reveal } from "@/components/visuals/ink";
import type { SlideProps } from "@/lib/deck";
import { hash01, rectPath } from "@/lib/geometry";
import { Svg } from "./shared";

const DOOR = { x: 1480, y: 450, w: 230, h: 450 };

type Dot = {
  sy: number;
  tx: number;
  ty: number;
  launch: number;
  travel: number;
  front: boolean;
  freq: number;
  phase: number;
};

/** 44 attackers with fixed start rows, arrival spots and tapping rhythms. */
const DOTS: Dot[] = Array.from({ length: 44 }, (_, i) => {
  const depth = Math.pow(hash01(i + 400), 1.6); // most crowd close to the door
  const ty = DOOR.y + 30 + hash01(i + 500) * (DOOR.h - 50);
  return {
    sy: 480 + hash01(i + 300) * 420,
    tx: DOOR.x - 26 - depth * 300,
    ty,
    launch: i * 0.045 + hash01(i + 600) * 0.45,
    travel: 1.3 + hash01(i + 700) * 0.6,
    front: depth < 0.14,
    freq: 1.4 + hash01(i + 800) * 1.4, // ≤ 2.8 taps per second (§5.4: max 3)
    phase: hash01(i + 900),
  };
});

const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);

function Attacker({ dot, clock }: { dot: Dot; clock: MotionValue<number> }) {
  const x = useTransform(clock, (t) => {
    const k = Math.min(1, Math.max(0, (t - dot.launch) / dot.travel));
    const arrived = -40 + (dot.tx + 40) * easeOut(k);
    if (k < 1) return arrived;
    // gentle tapping: a short push toward the door, then back
    const p = ((t - dot.launch - dot.travel) * dot.freq + dot.phase) % 1;
    const push = dot.front ? 10 : 4;
    return arrived + (p < 0.18 ? Math.sin((p / 0.18) * Math.PI) * push : 0);
  });
  const y = useTransform(clock, (t) => {
    const k = Math.min(1, Math.max(0, (t - dot.launch) / dot.travel));
    return dot.sy + (dot.ty - dot.sy) * easeOut(k);
  });
  const opacity = useTransform(clock, (t) => Math.min(1, Math.max(0, (t - dot.launch) / 0.25)));
  return (
    <motion.g style={{ x, y, opacity }}>
      <path
        d="M0 -13 L13 0 L0 13 L-13 0 Z"
        fill="var(--attack)"
        stroke="var(--ink)"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </motion.g>
  );
}

function Crowd({ instant }: { instant: boolean }) {
  const { preview } = useSlide();
  const clock = useClock(!preview, instant ? 4 : 0);
  return (
    <g>
      {DOTS.map((dot, i) => (
        <Attacker key={i} dot={dot} clock={clock} />
      ))}
    </g>
  );
}

/** S02 — thousands of strangers knocking; who answers the door? */
export function S02Door({ step, instant }: SlideProps) {
  const leaf = rectPath(DOOR.x + 18, DOOR.y + 18, DOOR.w - 36, DOOR.h - 18, 4);
  return (
    <div className="absolute inset-0">
      <Svg>
        <Reveal show={step >= 1} instant={instant} duration={0.8}>
          <Ink d={`M${DOOR.x - 120} ${DOOR.y + DOOR.h} H${DOOR.x + DOOR.w + 110}`} />
          <Fill d={rectPath(DOOR.x, DOOR.y, DOOR.w, DOOR.h, 4)} fill="var(--paper)" />
          <Ink d={`M${DOOR.x} ${DOOR.y + DOOR.h} V${DOOR.y} H${DOOR.x + DOOR.w} V${DOOR.y + DOOR.h}`} w={5} />
          <Fill d={leaf} order={2} />
          <Ink d={leaf} order={2} />
          <Ink d={rectPath(DOOR.x + 48, DOOR.y + 60, DOOR.w - 96, 140, 4)} w={2} order={4} color="var(--ink-2)" />
          <Ink d={rectPath(DOOR.x + 48, DOOR.y + 250, DOOR.w - 96, 150, 4)} w={2} order={5} color="var(--ink-2)" />
          <Ink d={`M${DOOR.x + DOOR.w - 44} ${DOOR.y + 236} h0.1`} w={12} order={6} />
        </Reveal>
        {step >= 1 && <Crowd instant={instant} />}
      </Svg>

      <div className="absolute top-[96px] left-[96px]">
        <Headline
          lines={["Thousands of unknown machines", "are knocking on your network."]}
          size={88}
          instant={instant}
        />
        <Headline lines={["Who answers the door?"]} size={110} instant={instant} delay={1.2} className="mt-[36px]" />
      </div>
    </div>
  );
}
