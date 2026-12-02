"use client";

import { motion } from "motion/react";
import { Firewall } from "@/components/visuals/Firewall";
import { Fill, Ink, Label, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Laptop } from "@/components/visuals/Laptop";
import { inkCirclePath, Tick } from "@/components/visuals/marks";
import { Mover } from "@/components/visuals/Mover";
import { Packet } from "@/components/visuals/Packet";
import type { SlideProps } from "@/lib/deck";
import { rectPath, route } from "@/lib/geometry";
import { dur, ease, packetSpeed, tr } from "@/lib/motion";
import { Svg } from "./shared";

const LANE_Y = 300;
const NODE_X = 140;
const GATES = [290, 700, 1110, 1520] as const;
const LANE = route([
  [NODE_X + 38, LANE_Y],
  [1698, LANE_Y],
]);

const TYPES = [
  { name: "PACKET FILTER", desc: "reads the label" },
  { name: "STATEFUL", desc: "checks the conversation" },
  { name: "NEXT-GEN", desc: "opens the parcel" },
  { name: "WAF", desc: "reads web requests" },
] as const;

/** Distance along the lane where the packet rests at a given step. */
function restAt(step: number): number {
  if (step <= 0) return 60;
  return LANE.distAtX(GATES[Math.min(step, 4) - 1]);
}

const travel = (a: number, b: number) => Math.min(1.3, Math.max(0.5, Math.abs(b - a) / packetSpeed));

/** S11 — four checkpoints, each looking deeper into the same packet. */
export function S11Types({ step, direction, instant }: SlideProps) {
  const to = restAt(step);
  const from = direction === 1 ? (step === 0 ? 0 : restAt(step - 1)) : restAt(step + 1);
  const moveTime = travel(from, to);
  const arrive = instant ? 0 : moveTime * 0.85;

  return (
    <div className="absolute inset-0">
      <Svg>
        <Reveal instant={instant} duration={1}>
          <Ink d={`M${NODE_X + 38} ${LANE_Y} H1698`} />
          <InternetNode x={NODE_X} y={LANE_Y} />
          <Laptop x={1760} y={LANE_Y + 44} />
        </Reveal>

        {TYPES.map((type, i) => {
          const lit = step >= i + 1;
          const gx = GATES[i];
          // the drawing for the gate the packet is entering waits for it to arrive
          const delay = step === i + 1 ? arrive : 0;
          return (
            <g key={type.name}>
              <motion.g
                initial={false}
                animate={{ opacity: lit ? 1 : 0.3 }}
                transition={tr(instant, { duration: dur.base, delay: lit ? delay : 0, ease: ease.out })}
              >
                <g transform={`translate(${gx} ${LANE_Y}) scale(0.6)`}>
                  <Reveal instant={instant} delay={0.2 + i * 0.12}>
                    <Firewall x={0} y={0} />
                  </Reveal>
                </g>
              </motion.g>

              <DimText x={gx} y={500} lit={lit} instant={instant} delay={delay} mono size={30} weight={600}>
                {type.name}
              </DimText>
              <DimText x={gx} y={548} lit={lit} instant={instant} delay={delay} size={32} weight={400}>
                {type.desc}
              </DimText>

              <Reveal show={lit} instant={instant} delay={delay} duration={0.7}>
                {i === 0 && <LabelCard x={gx} />}
                {i === 1 && <MiniConnections x={gx} lit={lit} instant={instant} delay={delay} />}
                {i === 2 && <OpenParcel x={gx} open={lit} instant={instant} delay={delay} />}
                {i === 3 && <WebRequest lit={lit} instant={instant} delay={delay} />}
              </Reveal>
            </g>
          );
        })}

        <Mover
          route={LANE}
          to={[from, to]}
          fade={step === 0 && direction === 1 ? [0, 1] : undefined}
          duration={moveTime}
          instant={instant}
        >
          <Packet />
        </Mover>
      </Svg>
    </div>
  );
}

/** Text that is ink-2 while its gate is dimmed and ink once lit (both pass 4.5:1). */
function DimText({
  x,
  y,
  lit,
  instant,
  delay,
  mono = false,
  size,
  weight,
  children,
}: {
  x: number;
  y: number;
  lit: boolean;
  instant: boolean;
  delay: number;
  mono?: boolean;
  size: number;
  weight: number;
  children: string;
}) {
  const t = tr(instant, { duration: dur.base, delay: lit ? delay : 0, ease: ease.out });
  const common = {
    x,
    y,
    textAnchor: "middle" as const,
    className: mono ? "font-mono" : "font-sans",
    fontSize: size,
    fontWeight: weight,
  };
  return (
    <g>
      <motion.text {...common} fill="var(--ink-2)" initial={false} animate={{ opacity: lit ? 0 : 1 }} transition={t}>
        {children}
      </motion.text>
      <motion.text {...common} fill="var(--ink)" initial={false} animate={{ opacity: lit ? 1 : 0 }} transition={t}>
        {children}
      </motion.text>
    </g>
  );
}

/** 1 · Packet filter: a luggage-tag label with the addresses and port. */
function LabelCard({ x }: { x: number }) {
  const x0 = x - 180;
  const x1 = x + 180;
  const y0 = 600;
  const y1 = 772;
  const tag = `M${x0 + 34} ${y0} H${x1 - 8} Q${x1} ${y0} ${x1} ${y0 + 8} V${y1 - 8} Q${x1} ${y1} ${x1 - 8} ${y1} H${x0 + 34} L${x0} ${y1 - 34} V${y0 + 34} Z`;
  return (
    <g>
      <Fill d={tag} />
      <Ink d={tag} w={4} />
      <Ink d={`M${x0 + 24} ${(y0 + y1) / 2 - 7} a7 7 0 1 0 0.1 0`} w={3} order={2} />
      <Label x={x0 + 56} y={y0 + 52} anchor="start" weight={400} order={2}>
        SRC 203.0.113.7
      </Label>
      <Label x={x0 + 56} y={y0 + 96} anchor="start" weight={400} order={3}>
        DST 192.168.1.10
      </Label>
      <Label x={x0 + 56} y={y0 + 140} anchor="start" order={4}>
        TCP 443
      </Label>
    </g>
  );
}

/** 2 · Stateful: a tiny connection table; the matching conversation is found. */
function MiniConnections({ x, lit, instant, delay }: { x: number; lit: boolean; instant: boolean; delay: number }) {
  const x0 = x - 160;
  const frame = rectPath(x0, 600, 320, 172, 10);
  return (
    <g>
      <Fill d={frame} fill="var(--paper)" />
      <motion.path
        d={rectPath(x0 + 10, 670, 300, 44, 8)}
        fill="var(--safe-bg)"
        stroke="var(--ink)"
        strokeWidth={3}
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: lit ? 1 : 0 }}
        transition={tr(instant, { duration: dur.fast, delay: delay + 0.55 })}
      />
      <Ink d={frame} />
      <Ink d={`M${x0 + 12} 656 H${x0 + 308}`} w={2} order={2} />
      <Label x={x0 + 28} y={644} anchor="start" color="var(--ink-2)" order={1}>
        IN
      </Label>
      <Label x={x0 + 148} y={644} anchor="start" color="var(--ink-2)" order={1}>
        OUT
      </Label>
      <Label x={x0 + 28} y={702} anchor="start" weight={400} order={2}>
        51544
      </Label>
      <Label x={x0 + 148} y={702} anchor="start" weight={400} order={2}>
        443
      </Label>
      <Label x={x0 + 28} y={752} anchor="start" weight={400} order={3}>
        49210
      </Label>
      <Label x={x0 + 148} y={752} anchor="start" weight={400} order={3}>
        53
      </Label>
      <Tick x={x0 + 272} y={692} size={0.62} show={lit} instant={instant} delay={delay + 0.75} />
    </g>
  );
}

/** 3 · Next-gen: the parcel opens and shows what application is inside. */
function OpenParcel({ x, open, instant, delay }: { x: number; open: boolean; instant: boolean; delay: number }) {
  const bx = x - 62;
  const top = 700;
  const closedFlap = `M${bx + 6} ${top + 6} L${x} ${top + 48} L${bx + 118} ${top + 6}`;
  const openFlap = `M${bx + 6} ${top + 2} L${x} ${top - 40} L${bx + 118} ${top + 2}`;
  const t = tr(instant, { duration: dur.base, delay: delay + 0.2, ease: ease.out });
  return (
    <g>
      {/* the tag rises out of the envelope (drawn first so the body hides it) */}
      <motion.g
        initial={instant ? false : { y: 90, opacity: 0 }}
        animate={open ? { y: 0, opacity: 1 } : { y: 90, opacity: 0 }}
        transition={tr(instant, { duration: dur.base, delay: delay + 0.45, ease: ease.out })}
      >
        <path d={rectPath(x - 156, 598, 312, 54, 8)} fill="var(--paper)" stroke="var(--ink)" strokeWidth={3} />
        <text x={x} y={635} textAnchor="middle" className="font-mono" fontSize={28} fontWeight={600} fill="var(--ink)">
          app: file upload
        </text>
      </motion.g>
      <path d={rectPath(bx, top, 124, 86, 12)} fill="var(--safe)" stroke="var(--ink)" strokeWidth={3} />
      <motion.path
        initial={false}
        animate={{ d: open ? openFlap : closedFlap }}
        transition={t}
        fill="none"
        stroke={open ? "var(--ink)" : "var(--paper)"}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={`M${bx + 20} ${top + 62} H${bx + 50} M${bx + 20} ${top + 72} H${bx + 66}`} stroke="var(--paper)" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** 4 · WAF: reads the HTTP request itself; the SQL injection is circled. */
function WebRequest({ lit, instant, delay }: { lit: boolean; instant: boolean; delay: number }) {
  // Plex Mono advance = 0.6 em → 16.8 px at 28 px. Right-aligned to the safe margin.
  const line = "GET /login?user=' OR 1=1 --";
  const cw = 16.8;
  const x0 = 1824 - line.length * cw;
  const injStart = x0 + 16 * cw;
  const injW = 11 * cw;
  return (
    <g>
      <Label x={x0} y={690} anchor="start" weight={400}>
        <tspan>GET /login?user=</tspan>
        <tspan fontWeight={600}>&apos; OR 1=1 --</tspan>
      </Label>
      <g transform={`translate(${injStart + injW / 2} ${680})`}>
        <motion.path
          d={inkCirclePath(injW - 8, 34, 3)}
          fill="none"
          stroke="var(--attack)"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={instant ? false : { pathLength: 0, opacity: 0 }}
          animate={lit ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
          transition={tr(instant, {
            pathLength: { duration: dur.base, delay: delay + 0.6, ease: ease.out },
            opacity: { duration: 0.05, delay: delay + 0.6 },
          })}
        />
      </g>
    </g>
  );
}
