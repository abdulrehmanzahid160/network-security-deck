"use client";

import { motion } from "motion/react";
import { Caption } from "@/components/visuals/Caption";
import { InkCircle } from "@/components/visuals/marks";
import type { SlideProps } from "@/lib/deck";
import { dur, ease, tr } from "@/lib/motion";
import { Svg } from "./shared";

const CX = 960;
const CY = 272;

// Label card (HTML, stage coordinates)
const CARD = { x: 560, y: 430, w: 800, pad: 24, row: 62 };
const ROWS: [string, string][] = [
  ["SOURCE IP", "203.0.113.7"],
  ["DESTINATION IP", "192.168.1.10"],
  ["SOURCE PORT", "51544"],
  ["DESTINATION PORT", "443"],
  ["PROTOCOL", "TCP"],
];
const rowCenter = (i: number) => CARD.y + CARD.pad + i * CARD.row + CARD.row / 2;

// The envelope flap: closed (a V inside the body) and open (a triangle above it).
const FLAP_CLOSED = "M-112 -80 L0 6 L112 -80";
const FLAP_OPEN = "M-112 -80 L0 -166 L112 -80";

/** S05 — one packet, opened up: the label a basic firewall reads. */
export function S05Packet({ step, instant }: SlideProps) {
  const open = step >= 1;
  const t = tr(instant, { duration: dur.base, ease: ease.inOut });
  return (
    <div className="absolute inset-0">
      <Svg>
        <motion.g
          initial={instant ? false : { x: -1250 }}
          animate={{ x: 0 }}
          transition={tr(instant, { duration: dur.slow, ease: ease.out })}
        >
          <g transform={`translate(${CX} ${CY})`}>
            {/* open flap sits behind the body */}
            <motion.path
              initial={false}
              animate={{ d: open ? FLAP_OPEN : FLAP_CLOSED, opacity: open ? 1 : 0 }}
              transition={t}
              fill="var(--safe)"
              stroke="var(--ink)"
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <rect
              x={-112}
              y={-80}
              width={224}
              height={160}
              rx={26}
              fill="var(--safe)"
              stroke="var(--ink)"
              strokeWidth={4}
            />
            <motion.path
              initial={false}
              animate={{ d: open ? FLAP_OPEN : FLAP_CLOSED, opacity: open ? 0 : 1 }}
              transition={t}
              fill="none"
              stroke="var(--paper)"
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M-76 34 H-22 M-76 54 H10" stroke="var(--paper)" strokeWidth={8} strokeLinecap="round" />
          </g>
        </motion.g>
      </Svg>

      {/* the data: behind the label, greyed — a basic firewall never looks here */}
      <motion.div
        className="absolute rounded-[12px] border-[3px] border-line bg-fill px-[28px] py-[22px]"
        style={{ left: 1110, top: CARD.y + 46, width: 420, height: 270 }}
        initial={false}
        animate={step >= 2 ? { opacity: 1, x: 0 } : { opacity: 0, x: -200 }}
        transition={tr(instant, { duration: dur.base, ease: ease.out })}
      >
        <div className="text-right font-mono text-[28px] font-semibold text-ink-2">DATA</div>
        <svg width={360} height={150} viewBox="0 0 360 150" className="mt-[10px]" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M${150} ${14 + i * 30} H${340 - ((i * 47) % 90)}`}
              stroke="var(--line)"
              strokeWidth={8}
              strokeLinecap="round"
            />
          ))}
        </svg>
      </motion.div>

      {/* the label card unfolds below the packet */}
      <motion.div
        className="absolute rounded-[14px] border-[3px] border-ink bg-paper font-mono"
        style={{ left: CARD.x, top: CARD.y, width: CARD.w, padding: `${CARD.pad}px 36px`, originY: 0 }}
        initial={instant ? false : { scaleY: 0, opacity: 0 }}
        animate={open ? { scaleY: 1, opacity: 1 } : { scaleY: 0, opacity: 0 }}
        transition={tr(instant, { duration: 0.45, ease: ease.out })}
      >
        {ROWS.map(([label, value], i) => (
          <motion.div
            key={label}
            className="flex items-center justify-between text-[36px]"
            style={{ height: CARD.row }}
            initial={instant ? false : { opacity: 0 }}
            animate={{ opacity: open ? 1 : 0 }}
            transition={tr(instant, { duration: dur.fast, delay: open ? 0.3 + i * 0.08 : 0 })}
          >
            <span className="text-ink-2">{label}</span>
            <span className="font-semibold text-ink">{value}</span>
          </motion.div>
        ))}
      </motion.div>

      <Svg className="pointer-events-none">
        <InkCircle
          x={CX}
          y={rowCenter(3)}
          w={CARD.w - 40}
          h={40}
          show={step >= 3}
          instant={instant}
          delay={0.1}
          seed={3}
        />
      </Svg>

      <Caption
        text={step >= 3 ? "This decides which door." : "A basic firewall reads the label, not the data."}
        show={step >= 2}
        instant={instant}
      />
    </div>
  );
}
