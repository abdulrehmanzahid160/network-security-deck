"use client";

import { motion } from "motion/react";
import { rectPath } from "@/lib/geometry";
import { dur, ease, tr } from "@/lib/motion";
import { Cross } from "./marks";
import { Fill, Ink, Label, useReveal } from "./ink";

export type DoorState = "open" | "closed" | "locked";
export type Door = { port: number; service: string; state: DoorState; hit?: boolean };

const PAD = 56;
const DOOR_W = 100;
const GAP = 44;
const GROUND = 420;
const DOOR_TOP = 250;
const DOOR_H = GROUND - DOOR_TOP;

export function buildingWidth(n: number): number {
  return 2 * PAD + n * DOOR_W + (n - 1) * GAP;
}

/** Centre of door i's opening, in the building's parent coordinates. */
export function doorCenter(bx: number, by: number, i: number): [number, number] {
  return [bx + PAD + i * (DOOR_W + GAP) + DOOR_W / 2, by + DOOR_TOP + DOOR_H / 2 + 20];
}

/** The point just in front of door i, at packet height (where packets queue). */
export function doorStep(bx: number, by: number, i: number): [number, number] {
  return [bx + PAD + i * (DOOR_W + GAP) + DOOR_W / 2, by + GROUND - 36];
}

/**
 * §5.5 Building: a server seen as a building whose doors are ports.
 * Origin = top-left of the facade; the ground line is at y + 420.
 */
export function Building({
  x,
  y,
  ip,
  doors,
}: {
  x: number;
  y: number;
  ip: string;
  doors: Door[];
}) {
  const W = buildingWidth(doors.length);
  const signW = 360;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Fill d={rectPath(0, 0, W, GROUND, 4)} fill="var(--paper)" />
      <Ink d={`M0 ${GROUND} V0 H${W} V${GROUND}`} />
      <Ink d={`M-14 0 H${W + 14}`} w={6} order={1} />
      <Ink d={`M-70 ${GROUND} H${W + 70}`} order={1} />

      <Fill d={rectPath(W / 2 - signW / 2, 52, signW, 76, 8)} order={2} />
      <Ink d={rectPath(W / 2 - signW / 2, 52, signW, 76, 8)} order={2} />
      <Label x={W / 2} y={103} size={36}>
        {ip}
      </Label>

      {doors.map((door, i) => {
        const dx = PAD + i * (DOOR_W + GAP);
        return (
          <g key={door.port}>
            <Ink d={rectPath(dx + 14, 168, DOOR_W - 28, 44, 4)} w={2} order={3 + i} color="var(--ink-2)" />
            <DoorLeaf x={dx} door={door} order={3 + i} />
            <Label x={dx + DOOR_W / 2} y={GROUND + 46} size={32} order={4 + i}>
              {door.port}
            </Label>
            <Label x={dx + DOOR_W / 2} y={GROUND + 82} size={28} weight={400} color="var(--ink-2)" order={4 + i}>
              {door.service}
            </Label>
          </g>
        );
      })}
    </g>
  );
}

function DoorLeaf({ x, door, order }: { x: number; door: Door; order: number }) {
  const { instant } = useReveal();
  const open = door.state === "open";
  const t = tr(instant, { duration: dur.base, ease: ease.inOut });
  const frame = rectPath(x, DOOR_TOP, DOOR_W, DOOR_H, 3);
  const r = x + DOOR_W;
  const closedLeaf = `M${x} ${DOOR_TOP} L${r} ${DOOR_TOP} L${r} ${GROUND} L${x} ${GROUND} Z`;
  const openLeaf = `M${x} ${DOOR_TOP} L${x + 30} ${DOOR_TOP + 14} L${x + 30} ${GROUND - 14} L${x} ${GROUND} Z`;
  return (
    <g>
      {/* the dark gap behind an open door */}
      <Fill d={frame} fill="var(--ink)" order={order} />
      <motion.path
        d={frame}
        fill="var(--attack)"
        initial={false}
        animate={{ opacity: door.hit ? 0.9 : 0 }}
        transition={tr(instant, { duration: door.hit ? 0.12 : 0.6, ease: ease.out })}
      />
      <motion.path
        initial={false}
        animate={{ d: open ? openLeaf : closedLeaf }}
        transition={t}
        fill="var(--fill)"
        stroke="var(--ink)"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <motion.g initial={false} animate={{ opacity: open ? 0 : 1 }} transition={tr(instant, { duration: dur.fast })}>
        <circle cx={r - 18} cy={DOOR_TOP + 92} r={5} fill="var(--ink)" />
        <path
          d={`M${x + 16} ${DOOR_TOP + 22} H${r - 16} M${x + 16} ${DOOR_TOP + 140} H${r - 16}`}
          stroke="var(--line)"
          strokeWidth={2}
          strokeLinecap="round"
        />
      </motion.g>
      <Ink d={frame} order={order} />
      <Cross x={x + DOOR_W / 2} y={DOOR_TOP + 52} show={door.state === "locked"} instant={instant} size={0.8} />
    </g>
  );
}
