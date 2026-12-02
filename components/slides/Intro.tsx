"use client";

import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useSlide } from "@/components/engine/SlideContext";
import { Caption, Headline } from "@/components/visuals/Caption";
import { Firewall } from "@/components/visuals/Firewall";
import { Reveal } from "@/components/visuals/ink";
import { NetworkMap } from "@/components/visuals/NetworkMap";
import { Packet } from "@/components/visuals/Packet";
import type { SlideProps } from "@/lib/deck";
import { GATE, NODES, gateDistance, mapRoute, laneRoute, type Dest, type Lane } from "@/lib/map";
import { dur, ease } from "@/lib/motion";

/**
 * S04 Intro (§8 beat sheet, ~35 s). Self-contained so it can later be
 * swapped for a pre-rendered video (milestone 7). Everything on screen is a
 * pure function of one clock `t`, so it restarts identically with R and an
 * arrival by URL simply shows the final frame.
 */

const END = 35;
const V = 300; // px/s for intro traffic
const STOP_BEFORE_GATE = 62; // a blocked packet's centre stops at the wall face

type Kind = "good" | "attack";
type Spec = { lane: Lane; dest: Dest; gateAt: number; kind: Kind; phase: 1 | 2 };

// Phase 1 (3 → 17 s): open border. Attacks mix in from ~10 s, one reaches laptop A at ~14 s.
const PHASE1: Spec[] = [
  [1, "laptopA", 4.7],
  [0, "rack", 5.4],
  [2, "laptopB", 6.0],
  [1, "rack", 6.6],
  [0, "laptopA", 7.2],
  [2, "rack", 7.8],
  [1, "laptopB", 8.4],
  [0, "rack", 9.0],
  [2, "laptopA", 9.6],
  [1, "rack", 10.2],
  [0, "laptopB", 10.8],
  [2, "rack", 11.5],
  [0, "rack", 13.6],
  [1, "laptopB", 14.6],
].map(([lane, dest, gateAt]) => ({ lane, dest, gateAt, kind: "good", phase: 1 }) as Spec);

const ATTACKS1: Spec[] = [
  [2, 11.9], // the one that gets through: reaches laptop A at ~14.1 s
  [1, 12.6],
  [0, 13.2],
  [2, 14.0],
  [1, 15.2],
].map(([lane, gateAt]) => ({ lane: lane as Lane, dest: "laptopA", gateAt, kind: "attack", phase: 1 }));

// Phase 2 (20 → 31 s): the firewall decides at the gate.
const PATTERN: Kind[] = ["good", "good", "attack", "good", "attack", "good", "good", "attack", "good", "attack"];
const DESTS: Dest[] = ["laptopA", "rack", "laptopB"];
const PHASE2: Spec[] = Array.from({ length: 20 }, (_, i) => ({
  lane: ([1, 0, 2] as const)[i % 3],
  dest: DESTS[i % 3],
  gateAt: 20 + i * 0.55,
  kind: PATTERN[i % PATTERN.length],
  phase: 2 as const,
}));

const ALL = [...PHASE1, ...ATTACKS1, ...PHASE2];

const launchOf = (s: Spec) => s.gateAt - gateDistance(s.lane) / V;
const hitOf = (s: Spec) => launchOf(s) + (gateDistance(s.lane) - STOP_BEFORE_GATE) / V;

const ALLOWED_AT = PHASE2.filter((s) => s.kind === "good").map((s) => s.gateAt);
const BLOCKED_AT = PHASE2.filter((s) => s.kind === "attack").map(hitOf);

// Beats: discrete moments that switch React state (everything else is continuous).
const BEATS = [0, 3, 9, 14.2, 17.3, 19, 19.8, 29, 32.2];
const beatAt = (t: number) => BEATS.filter((b) => t >= b).length - 1;

const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
const smooth = (k: number) => {
  const x = clamp01(k);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** Camera: scale `s` with focus point f drawn at screen point p. */
function cameraAt(t: number): string {
  let s = 1;
  let fx = 960;
  let fy = 600;
  let px = 960;
  let py = 600;
  if (t >= 17) s = 1 - 0.07 * smooth((t - 17) / 2.2); // ease back as the wall rises
  if (t >= 29) {
    const k = smooth((t - 29) / 3);
    s = 0.93 + (1.6 - 0.93) * k;
    fy = 600 + 60 * k;
    px = 960 + 420 * k;
    py = 600 + 20 * k;
    fx = 960;
  }
  const tx = px - s * fx;
  const ty = py - s * fy;
  return `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})`;
}

const AUDIO = process.env.NEXT_PUBLIC_INTRO_AUDIO === "1";

export function Intro({ instant }: SlideProps) {
  const { preview } = useSlide();
  const reduced = useReducedMotion() ?? false;
  const still = instant || preview;
  const clock = useMotionValue(still ? END : 0);

  useAnimationFrame((time) => {
    if (still) return;
    const v = Math.min(END, time / 1000);
    if (v !== clock.get()) clock.set(v);
  });

  const [beat, setBeat] = useState(() => beatAt(clock.get()));
  useMotionValueEvent(clock, "change", (t) => {
    const b = beatAt(t);
    setBeat((prev) => (prev === b ? prev : b));
  });

  const camera = useRef<SVGGElement>(null);
  useMotionValueEvent(clock, "change", (t) => {
    if (!reduced) camera.current?.setAttribute("transform", cameraAt(t));
  });

  const dim = useTransform(clock, (t) => 1 - 0.85 * smooth((t - 32) / 1.6));

  // Optional music, started by the same keypress that entered the slide.
  useEffect(() => {
    if (!AUDIO || still) return;
    const audio = new Audio("/intro.mp3");
    audio.play().catch(() => {});
    return () => audio.pause();
  }, [still]);

  return (
    <div className="absolute inset-0">
      <svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080" aria-hidden>
        <g ref={camera} transform={reduced ? undefined : cameraAt(clock.get())}>
          <motion.g style={{ opacity: dim }}>
            <NetworkMap instant={instant || preview} compromised={beat >= 3 && beat < 5}>
              {!reduced &&
                ALL.map((spec, i) => <IntroPacket key={i} spec={spec} clock={clock} />)}
              {NODES.map((n, i) => (
                <AlertRing key={i} x={n.x} y={n.y} i={i} clock={clock} />
              ))}
            </NetworkMap>
          </motion.g>
          <Reveal show={beat >= 4} instant={instant || preview}>
            <Firewall x={GATE[0]} y={GATE[1]} gate={beat >= 7} />
          </Reveal>
          <motion.g style={{ opacity: dim }}>
            {ALLOWED_AT.map((at, i) => (
              <ClockMark key={`t${i}`} kind="tick" at={at} x={1014} y={604} clock={clock} />
            ))}
            {BLOCKED_AT.map((at, i) => (
              <ClockMark key={`c${i}`} kind="cross" at={at} x={882} y={604} clock={clock} />
            ))}
          </motion.g>
        </g>
      </svg>

      <motion.div
        className="absolute top-[96px] right-[96px] flex gap-[56px] font-mono"
        style={{ opacity: dim }}
        initial={false}
        animate={{ y: beat >= 6 ? 0 : -8 }}
      >
        <Tally label="ALLOWED" times={ALLOWED_AT} clock={clock} show={beat >= 6} tone="safe" />
        <Tally label="BLOCKED" times={BLOCKED_AT} clock={clock} show={beat >= 6} tone="attack" />
      </motion.div>

      <Caption text="No one checked." show={beat === 3} instant={instant} />

      <div className="absolute top-[364px] left-[96px] w-[1100px]">
        <Headline
          lines={["But how does it", "decide who", "gets in?"]}
          size={112}
          show={beat >= 8}
          instant={instant || preview}
        />
      </div>
    </div>
  );
}

/** One packet of intro traffic: travel, and (phase 2) pass or bounce at the gate. */
function IntroPacket({ spec, clock }: { spec: Spec; clock: MotionValue<number> }) {
  const launch = launchOf(spec);
  const blocked = spec.kind === "attack" && spec.phase === 2;
  const full = mapRoute(spec.lane, spec.dest);
  const lane = laneRoute(spec.lane);
  const stop = lane.length - STOP_BEFORE_GATE;
  const hit = hitOf(spec);

  const place = (t: number): [number, number, number] => {
    const local = t - launch;
    if (local < 0) return [0, 0, 0];
    if (!blocked) {
      const d = local * V;
      if (d > full.length) return [0, 0, 0];
      const [x, y] = full.at(d);
      const fade = Math.min(1, local / 0.35, (full.length - d) / (V * 0.3));
      return [x, y, fade];
    }
    // blocked: travel → recoil 12 px → hold (cross) → back out the way it came, fading
    let d: number;
    let o = Math.min(1, local / 0.35);
    if (t < hit) d = local * V;
    else if (t < hit + 0.18) d = stop - 12 * Math.sin(((t - hit) / 0.18) * (Math.PI / 2));
    else if (t < hit + 0.6) d = stop - 12;
    else {
      const k = clamp01((t - hit - 0.6) / 0.9);
      d = stop - 12 - 150 * k * k;
      o = 1 - k;
    }
    const [x, y] = lane.at(d);
    return [x, y, o];
  };

  const x = useTransform(clock, (t) => place(t)[0]);
  const y = useTransform(clock, (t) => place(t)[1]);
  const opacity = useTransform(clock, (t) => place(t)[2]);
  return (
    <motion.g style={{ x, y, opacity }}>
      <Packet kind={spec.kind} />
    </motion.g>
  );
}

/** Pulsing orange rings on the attackers' nodes, 9–14.5 s, one pulse per second. */
function AlertRing({ x, y, i, clock }: { x: number; y: number; i: number; clock: MotionValue<number> }) {
  const p = (t: number) => (((t - 9) / 1.0 + i * 0.33) % 1 + 1) % 1;
  const window = (t: number) => clamp01((t - 9) / 0.4) * clamp01((14.6 - t) / 0.4);
  const r = useTransform(clock, (t) => 40 + 34 * p(t));
  const opacity = useTransform(clock, (t) => window(t) * (1 - p(t)) * 0.9);
  return <motion.circle cx={x} cy={y} r={r} fill="none" stroke="var(--attack)" strokeWidth={4} style={{ opacity }} />;
}

/** A tick or cross that draws at time `at` and fades ~0.8 s later (clock-driven). */
function ClockMark({
  kind,
  at,
  x,
  y,
  clock,
}: {
  kind: "tick" | "cross";
  at: number;
  x: number;
  y: number;
  clock: MotionValue<number>;
}) {
  const pathLength = useTransform(clock, (t) => clamp01((t - at) / 0.22));
  const opacity = useTransform(clock, (t) => (t < at ? 0 : 1 - clamp01((t - at - 0.55) / 0.3)));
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
        style={{ pathLength, opacity }}
      />
    </g>
  );
}

/** ALLOWED / BLOCKED readout: counts the gate events that have happened by t. */
function Tally({
  label,
  times,
  clock,
  show,
  tone,
}: {
  label: string;
  times: number[];
  clock: MotionValue<number>;
  show: boolean;
  tone: "safe" | "attack";
}) {
  const text = useTransform(clock, (t) => String(times.filter((at) => at <= t).length));
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          className="flex flex-col items-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: dur.base, ease: ease.out }}
        >
          <span className="text-[28px] font-semibold text-ink">{label}</span>
          <motion.span
            className={`text-[72px] leading-none font-semibold tabular-nums ${
              tone === "safe" ? "text-safe" : "text-attack"
            }`}
          >
            {text}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
