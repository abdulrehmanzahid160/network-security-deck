"use client";

import { motion } from "motion/react";
import { Caption } from "@/components/visuals/Caption";
import { Fill, Ink, Label, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Laptop } from "@/components/visuals/Laptop";
import { Cross, Tick } from "@/components/visuals/marks";
import { Mover } from "@/components/visuals/Mover";
import { Packet } from "@/components/visuals/Packet";
import { ServerRack } from "@/components/visuals/ServerRack";
import type { SlideProps } from "@/lib/deck";
import { rectPath, roundedPath, route } from "@/lib/geometry";
import { dur, ease, tr } from "@/lib/motion";
import { Svg } from "./shared";

/**
 * S15 Zero trust. The castle: one thick brick ring around everything, one way
 * in. An attacker slips through once and roams. Then the ring goes and every
 * machine gets its own gate that checks identity AND device on every request.
 */

// ── layout (stage coordinates) ─────────────────────────────────────────────
const RING = { x0: 420, x1: 1680, y0: 200, y1: 860, r: 90 };
const RING_GAP = { top: 490, bottom: 570 }; // the castle gate on the left side
const LA = { x: 700, y: 460 }; // laptop A hinge (the one that gets compromised)
const LB = { x: 700, y: 740 };
const SRV = { x: 1300, y: 440 };
const DB = { x: 1500, y: 650 };
const ATTACKER = { x: 200, y: 530 };

const GATES = [
  { x: 800, y: 420 }, // laptop A
  { x: 800, y: 700 }, // laptop B
  { x: 1200, y: 440 }, // server
  { x: 1400, y: 700 }, // database
] as const;

// Step 1: attacker → castle gate → laptop A → wanders to the server.
const SLIP = route([
  [238, 530],
  [560, 530],
  [560, 420],
  [762, 420],
  [900, 420],
  [900, 560],
  [1120, 560],
  [1120, 440],
  [1248, 440],
]);
const AT_LAPTOP = 510;
const AT_SERVER = 1350;

// Step 3: a legit request from laptop B, and the attacker's try from laptop A.
const FROM_LB = route([
  [762, 700],
  [900, 700],
  [900, 560],
  [1120, 560],
  [1120, 440],
  [1248, 440],
]);
const FROM_LA = route([
  [600, 420],
  [762, 420],
  [900, 420],
  [900, 560],
  [1120, 560],
  [1120, 440],
  [1248, 440],
]);
const AT_GATE_LB = 660; // packet centre at the server gate's face
const AT_GATE_LA = 822;

/** Open path along the ring, offset outward by `o`, leaving the castle-gate gap. */
function ringPath(o: number): string {
  const x0 = RING.x0 - o;
  const x1 = RING.x1 + o;
  const y0 = RING.y0 - o;
  const y1 = RING.y1 + o;
  const r = RING.r + o;
  return [
    `M${x0} ${RING_GAP.bottom}`,
    `V${y1 - r}`,
    `Q${x0} ${y1} ${x0 + r} ${y1}`,
    `H${x1 - r}`,
    `Q${x1} ${y1} ${x1} ${y1 - r}`,
    `V${y0 + r}`,
    `Q${x1} ${y0} ${x1 - r} ${y0}`,
    `H${x0 + r}`,
    `Q${x0} ${y0} ${x0} ${y0 + r}`,
    `V${RING_GAP.top}`,
  ].join(" ");
}

/** The castle wall: a 36 px band of bricks in running bond. */
function CastleRing({ show, instant }: { show: boolean; instant: boolean }) {
  return (
    <motion.g
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: show ? 1 : 0 }}
      transition={tr(instant, { duration: show ? dur.base : dur.base * 1.2, ease: ease.inOut })}
    >
      <path d={ringPath(0)} fill="none" stroke="var(--fill)" strokeWidth={36} />
      <path d={ringPath(9)} fill="none" stroke="var(--ink)" strokeWidth={15} strokeDasharray="3 34" />
      <path
        d={ringPath(-9)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={15}
        strokeDasharray="3 34"
        strokeDashoffset={18}
      />
      <path d={ringPath(0)} fill="none" stroke="var(--ink)" strokeWidth={2} />
      <path d={ringPath(18)} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
      <path d={ringPath(-18)} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
      <path
        d={`M${RING.x0 - 26} ${RING_GAP.top} H${RING.x0 + 26} M${RING.x0 - 26} ${RING_GAP.bottom} H${RING.x0 + 26}`}
        stroke="var(--ink)"
        strokeWidth={6}
        strokeLinecap="round"
      />
    </motion.g>
  );
}

/** A small gate of its own in front of one machine: two short brick stacks and an opening. */
function MiniGate({ x, y, order }: { x: number; y: number; order: number }) {
  const rows: string[] = [];
  for (const [top, bottom] of [
    [y - 64, y - 22],
    [y + 22, y + 64],
  ]) {
    const h = (bottom - top) / 4;
    for (let k = 0; k < 4; k++) {
      const ry = top + k * h;
      if (k % 2 === 0) rows.push(rectPath(x - 12, ry, 24, h, 2));
      else rows.push(rectPath(x - 12, ry, 12, h, 2), rectPath(x, ry, 12, h, 2));
    }
  }
  return (
    <g>
      {rows.map((d, i) => (
        <g key={i}>
          <Fill d={d} order={order} />
          <Ink d={d} w={2} order={order} />
        </g>
      ))}
      <Ink d={`M${x - 18} ${y - 22} H${x + 18} M${x - 18} ${y + 22} H${x + 18}`} w={5} order={order + 1} />
    </g>
  );
}

/** A database cylinder, origin = centre of the top ellipse. */
function Database({ x, y }: { x: number; y: number }) {
  const rx = 48;
  const ry = 14;
  const h = 100;
  const body = `M${x - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${x + rx} ${y + h} V${y}`;
  const top = `M${x - rx} ${y} A${rx} ${ry} 0 1 0 ${x + rx} ${y} A${rx} ${ry} 0 1 0 ${x - rx} ${y}`;
  const bands = `M${x - rx} ${y + 34} A${rx} ${ry} 0 0 0 ${x + rx} ${y + 34} M${x - rx} ${y + 67} A${rx} ${ry} 0 0 0 ${x + rx} ${y + 67}`;
  return (
    <g>
      <Fill d={`${body} Z`} />
      <Fill d={top} fill="var(--paper)" />
      <Ink d={body} />
      <Ink d={top} order={1} />
      <Ink d={bands} w={2} order={2} />
    </g>
  );
}

/** A check pill: "ID ✓" or "DEVICE ✗". */
function Pill({
  x,
  y,
  text,
  ok,
  show,
  instant,
  delay,
}: {
  x: number;
  y: number;
  text: string;
  ok: boolean;
  show: boolean;
  instant: boolean;
  delay: number;
}) {
  const w = text.length * 17 + 66;
  return (
    <g>
      <path d={rectPath(x, y - 22, w, 44, 10)} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2.5} />
      <text x={x + 14} y={y + 10} className="font-mono" fontSize={28} fontWeight={600} fill="var(--ink)">
        {text}
      </text>
      {ok ? (
        <Tick x={x + w - 26} y={y} size={0.62} show={show} instant={instant} delay={delay} />
      ) : (
        <Cross x={x + w - 26} y={y} size={0.62} show={show} instant={instant} delay={delay} />
      )}
    </g>
  );
}

const PILLS_X = 1136;
const PILLS_Y = 594;

export function S15ZeroTrust({ step, instant }: SlideProps) {
  const playSlip = step === 1 && !instant;
  const play3 = step === 3 && !instant;

  return (
    <div className="absolute inset-0">
      <Svg>
        <CastleRing show={step < 2} instant={instant} />

        {/* the network inside, and the attacker's line in */}
        <Reveal instant={instant} duration={0.9}>
          <InternetNode x={ATTACKER.x} y={ATTACKER.y} />
          <Label x={ATTACKER.x} y={ATTACKER.y + 80}>
            198.51.100.66
          </Label>
          <Ink d={roundedPath([[238, 530], [560, 530], [560, 420], [638, 420]], 20)} order={1} />
          <Ink d={roundedPath([[762, 420], [900, 420], [900, 700], [762, 700]], 20)} order={2} />
          <Ink d="M900 560 H1120" order={3} />
          <Ink d={roundedPath([[1248, 440], [1120, 440], [1120, 700], [1452, 700]], 20)} order={3} />
        </Reveal>
        <Reveal instant={instant} delay={0.4} duration={0.8}>
          <Laptop x={LA.x} y={LA.y} />
          <Laptop x={LB.x} y={LB.y} />
          <ServerRack x={SRV.x} y={SRV.y} />
          <Database x={DB.x} y={DB.y} />
          <Label x={LA.x} y={LA.y + 56}>LAPTOP</Label>
          <Label x={LB.x} y={LB.y + 56}>LAPTOP</Label>
          <Label x={SRV.x} y={SRV.y - 124}>SERVER</Label>
          <Label x={DB.x} y={DB.y + 156}>DATABASE</Label>
        </Reveal>

        {/* laptop A after the attacker gets in: compromised screen */}
        <motion.g
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: step >= 1 ? 1 : 0 }}
          transition={tr(instant, { duration: dur.fast, delay: step === 1 ? 0.8 : 0 })}
        >
          <path
            d={rectPath(LA.x - 53, LA.y - 79, 106, 68, 4)}
            fill="var(--atk-bg)"
            stroke="var(--ink)"
            strokeWidth={2}
          />
          <path d={`M${LA.x} ${LA.y - 66} V${LA.y - 38}`} stroke="var(--attack)" strokeWidth={6} strokeLinecap="round" />
          <circle cx={LA.x} cy={LA.y - 26} r={4} fill="var(--attack)" />
        </motion.g>

        {/* step 2+: every machine gets its own gate */}
        <Reveal show={step >= 2} instant={instant} delay={0.35} duration={0.5}>
          {GATES.map((g, i) => (
            <MiniGate key={i} x={g.x} y={g.y} order={i * 2} />
          ))}
        </Reveal>

        {/* step 1: in through the castle gate once, then free to roam */}
        {step === 1 && (
          <Mover
            route={SLIP}
            to={playSlip ? [0, AT_LAPTOP, AT_LAPTOP, AT_SERVER] : [AT_SERVER]}
            fade={playSlip ? [0, 1, 1, 1] : undefined}
            times={playSlip ? [0, 0.32, 0.42, 1] : undefined}
            duration={2.5}
            instant={instant}
          >
            <Packet kind="attack" />
          </Mover>
        )}

        {/* step 2: the attacker is still sitting on laptop A */}
        {step === 2 && (
          <motion.g
            initial={instant ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={tr(instant, { duration: dur.base, delay: 0.3 })}
          >
            <g transform="translate(600 420)">
              <Packet kind="attack" />
            </g>
          </motion.g>
        )}

        {/* step 3: a legit request passes the server's checks; the attacker's does not */}
        {step === 3 && (
          <>
            <Mover
              route={FROM_LB}
              to={play3 ? [0, 30, AT_GATE_LB, AT_GATE_LB, 760, 760] : [760]}
              fade={play3 ? [0, 1, 1, 1, 0, 0] : [0]}
              times={play3 ? [0, 0.05, 0.34, 0.52, 0.66, 1] : undefined}
              duration={2.5}
              instant={instant}
            >
              <Packet />
            </Mover>
            <Mover
              route={FROM_LA}
              to={play3 ? [0, 0, AT_GATE_LA, AT_GATE_LA, AT_GATE_LA - 12, AT_GATE_LA - 12] : [AT_GATE_LA - 12]}
              times={play3 ? [0, 0.28, 0.72, 0.8, 0.86, 1] : undefined}
              duration={2.5}
              instant={instant}
            >
              <Packet kind="attack" />
            </Mover>
          </>
        )}

        {/* the legit request's checks: identity ✓, device ✓ — then gone */}
        {play3 && (
          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.75, delay: 0.9, times: [0, 0.12, 0.8, 1] }}
          >
            <Pill x={PILLS_X} y={PILLS_Y} text="ID" ok show instant delay={0} />
            <Pill x={PILLS_X + 104} y={PILLS_Y} text="DEVICE" ok show instant delay={0} />
          </motion.g>
        )}

        {/* the attacker's checks: identity ✓ (stolen login), device ✗ (compromised laptop) */}
        <motion.g
          initial={false}
          animate={{ opacity: step === 3 ? 1 : 0 }}
          transition={tr(instant, { duration: 0.15, delay: step === 3 ? 1.85 : 0 })}
        >
          <Pill x={PILLS_X} y={PILLS_Y} text="ID" ok show={step === 3} instant={instant} delay={1.9} />
          <Pill
            x={PILLS_X + 104}
            y={PILLS_Y}
            text="DEVICE"
            ok={false}
            show={step === 3}
            instant={instant}
            delay={2.02}
          />
        </motion.g>
        <Cross x={1150} y={380} size={0.9} show={step === 3} instant={instant} delay={2.08} />
      </Svg>

      <Caption
        text={step >= 3 ? "Never trust, always verify." : "Old idea: trust everything inside the wall."}
        show={step !== 2}
        instant={instant}
      />
    </div>
  );
}
