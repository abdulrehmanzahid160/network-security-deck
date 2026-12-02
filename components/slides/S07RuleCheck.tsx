"use client";

import { motion } from "motion/react";
import { Caption } from "@/components/visuals/Caption";
import { Firewall } from "@/components/visuals/Firewall";
import { Ink, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Mover } from "@/components/visuals/Mover";
import { Packet } from "@/components/visuals/Packet";
import { RuleTable, type Rule, type Scan } from "@/components/visuals/RuleTable";
import { ServerRack } from "@/components/visuals/ServerRack";
import type { SlideProps } from "@/lib/deck";
import { route } from "@/lib/geometry";
import { Svg } from "./shared";

/**
 * S07 / S08 layout: the internet on the left, our web server on the right,
 * the firewall at x = 960 with its rule list mounted on top of the wall.
 */
export const GY = 620; // cable / gate height
const ROUTE = route([
  [218, GY],
  [1588, GY],
]);
const HIT = 894 - 218; // packet centre at the wall face
const END = ROUTE.length;
const SCAN_DELAY = 0.75;
const PER = 0.3;

export const RULES: Rule[] = [
  { id: "r1", action: "ALLOW", proto: "tcp", port: "443" },
  { id: "r2", action: "DENY", proto: "tcp", port: "22" },
  { id: "r3", action: "DENY", proto: "all", port: "—", note: "(default)" },
];

/** A tick or cross that draws, holds and fades: a one-off event at the gate. */
export function FlashMark({
  kind,
  x,
  y,
  delay,
}: {
  kind: "tick" | "cross";
  x: number;
  y: number;
  delay: number;
}) {
  const d =
    kind === "tick"
      ? "M-21 1 C-16 5 -11 10 -6 16 C1 4 9 -8 22 -20"
      : "M-17 -18 C-7 -7 3 4 18 18 M17 -17 C7 -6 -4 5 -17 17";
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.path
        d={d}
        fill="none"
        stroke={kind === "tick" ? "var(--safe)" : "var(--attack)"}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: [0, 1, 1, 1], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.15, delay, times: [0, 0.22, 0.75, 1] }}
      />
    </g>
  );
}

export type Shot = {
  kind: "good" | "attack";
  tag: string;
  /** rule positions the firewall checks, top to bottom; the last one matches */
  visit: number[];
  allowed: boolean;
};

/** Keyframes along the cable: travel to the wall, wait for the verdict, pass or bounce. */
function shotFrames(shot: Shot) {
  const decide = SCAN_DELAY + (shot.visit.length - 1) * PER + 0.42;
  if (shot.allowed) {
    const marks = [0, 0.05, 0.7, decide, decide + 0.8, decide + 0.95];
    const total = marks[marks.length - 1];
    return {
      decide,
      total,
      to: [0, 40, HIT, HIT, END - 40, END],
      fade: [0, 1, 1, 1, 1, 0],
      times: marks.map((m) => m / total),
    };
  }
  const marks = [0, 0.05, 0.7, decide, decide + 0.15, decide + 0.4, decide + 0.9];
  const total = marks[marks.length - 1];
  return {
    decide,
    total,
    to: [0, 40, HIT, HIT, HIT - 12, HIT - 12, HIT - 170],
    fade: [0, 1, 1, 1, 1, 1, 0],
    times: marks.map((m) => m / total),
  };
}

export function RuleStage({
  step,
  instant,
  rules,
  shot,
  caption,
}: {
  step: number;
  instant: boolean;
  rules: Rule[];
  shot: Shot | null;
  caption: string | null;
}) {
  const frames = shot ? shotFrames(shot) : null;
  const scan: Scan | null = shot ? { key: step, visit: shot.visit, delay: SCAN_DELAY, per: PER } : null;
  return (
    <div className="absolute inset-0">
      <Svg>
        <Reveal instant>
          <Ink d={`M218 ${GY} H1588`} />
          <InternetNode x={180} y={GY} label="THE INTERNET" />
          <ServerRack x={1640} y={GY} label="WEB SERVER" />
          {/* the rule list is mounted on the wall */}
          <Ink d={`M960 ${GY - 224} V378`} w={3} />
          <Firewall x={960} y={GY} />
        </Reveal>

        {shot && frames && (
          <g key={step}>
            <Mover
              route={ROUTE}
              to={frames.to}
              fade={frames.fade}
              times={frames.times}
              duration={frames.total}
              instant={instant}
            >
              <Packet kind={shot.kind} tag={shot.tag} />
            </Mover>
            {!instant &&
              (shot.allowed ? (
                <FlashMark kind="tick" x={1016} y={GY - 66} delay={frames.decide + 0.15} />
              ) : (
                <FlashMark kind="cross" x={880} y={GY - 70} delay={frames.decide + 0.12} />
              ))}
          </g>
        )}
      </Svg>

      <RuleTable x={578} y={100} rules={rules} scan={scan} instant={instant} />

      <Caption text={caption ?? ""} show={caption !== null} instant={instant} />
    </div>
  );
}

const SHOTS: (Shot | null)[] = [
  null,
  { kind: "good", tag: "TCP:443", visit: [0], allowed: true },
  { kind: "attack", tag: "TCP:22", visit: [0, 1], allowed: false },
  { kind: "attack", tag: "TCP:3389", visit: [0, 1, 2], allowed: false },
];

/** S07 — top to bottom, first match wins; default deny. */
export function S07RuleCheck({ step, instant }: SlideProps) {
  return (
    <RuleStage
      step={step}
      instant={instant}
      rules={RULES}
      shot={SHOTS[step]}
      caption={step < 3 ? "Top to bottom. First match wins." : "Not allowed? Not getting in. That's default deny."}
    />
  );
}
