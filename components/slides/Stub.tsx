"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { useSlide } from "@/components/engine/SlideContext";
import { Packet } from "@/components/visuals/Packet";
import type { SlideProps } from "@/lib/deck";
import { dur, ease, packetSpeed, tr } from "@/lib/motion";

const CABLE_Y = 620;
const X0 = 320;
const X1 = 1600;

/**
 * Milestone-1 stand-in for every slide. It proves the step model:
 * a packet rides the cable to station `step`; forward and back animate,
 * and arriving by URL / jump (instant) shows the end state directly.
 * Replaced slide by slide in milestones 2–5.
 */
export function Stub({ step, instant }: SlideProps) {
  const { index, def } = useSlide();
  const n = def.steps;
  const stationX = (i: number) => (n === 1 ? (X0 + X1) / 2 : X0 + (i * (X1 - X0)) / (n - 1));

  // The very first arrival waits for the cable to finish drawing.
  const [enterStep] = useState(step);
  const entering = !instant && step === enterStep;
  const travel = n === 1 ? 0.9 : Math.min(1.6, Math.max(0.5, (X1 - X0) / (n - 1) / packetSpeed));

  return (
    <div className="absolute inset-0">
      <div className="absolute top-[96px] left-[96px]">
        <div className="font-mono text-[28px] text-ink-2">
          S{String(index).padStart(2, "0")} · {def.id}
          {!def.core && " · optional"}
        </div>
        <h1 className="mt-4 text-[96px] leading-[1.05] font-bold tracking-[-0.01em]">{def.title}</h1>
      </div>

      <svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080" aria-hidden>
        <motion.path
          d={`M160 ${CABLE_Y} H1760`}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={3}
          strokeLinecap="round"
          initial={instant ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={tr(instant, { duration: dur.draw, ease: ease.inOut })}
        />

        {Array.from({ length: n }, (_, i) => {
          const x = stationX(i);
          return (
            <motion.g
              key={i}
              initial={instant ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={tr(instant, { delay: 0.3 + i * 0.06, duration: dur.fast, ease: ease.out })}
            >
              <circle cx={x} cy={CABLE_Y} r={16} fill="var(--paper)" stroke="var(--ink)" strokeWidth={3} />
              <motion.circle
                cx={x}
                cy={CABLE_Y}
                r={8}
                fill="var(--ink)"
                initial={false}
                animate={{ opacity: i <= step ? 1 : 0 }}
                transition={tr(instant, { duration: dur.fast, delay: i === step ? travel * 0.8 : 0 })}
              />
              <text
                x={x}
                y={CABLE_Y + 70}
                textAnchor="middle"
                className="font-mono"
                fontSize={28}
                fontWeight={600}
                fill={i <= step ? "var(--ink)" : "var(--ink-2)"}
              >
                {i + 1}
              </text>
            </motion.g>
          );
        })}

        <g transform={`translate(0 ${CABLE_Y - 58})`}>
          <motion.g
            initial={instant ? false : { x: -120 }}
            animate={{ x: stationX(step) }}
            transition={tr(instant, {
              duration: entering ? 1.1 : travel,
              delay: entering ? 0.45 : 0,
              ease: entering ? ease.out : ease.inOut,
            })}
          >
            <Packet tag={`STEP ${step + 1}`} />
          </motion.g>
        </g>
      </svg>

      <div className="absolute bottom-[96px] left-[96px] font-mono text-[28px] text-ink-2">
        {def.speaker} · {n} {n === 1 ? "step" : "steps"}
        {def.autoplay && " · autoplay, R restarts"}
      </div>
    </div>
  );
}
