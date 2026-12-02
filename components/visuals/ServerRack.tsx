"use client";

import { rectPath } from "@/lib/geometry";
import { Fill, Ink, Label } from "./ink";

/** Tall cabinet with 5 units; each unit has a status dot and a vent line. Origin = centre. */
export function ServerRack({
  x,
  y,
  label,
  scale = 1,
}: {
  x: number;
  y: number;
  label?: string;
  scale?: number;
}) {
  const units = [0, 1, 2, 3, 4];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Fill d={rectPath(-52, -100, 104, 200, 8)} fill="var(--paper)" />
      <Ink d={rectPath(-52, -100, 104, 200, 8)} />
      {units.map((k) => {
        const uy = -88 + k * 36;
        return (
          <g key={k}>
            <Fill d={rectPath(-42, uy, 84, 30, 4)} order={k} />
            <Ink d={rectPath(-42, uy, 84, 30, 4)} w={2} order={k + 1} />
            <Ink d={`M-29 ${uy + 15} h0.1`} w={8} order={k + 2} />
            <Ink d={`M-12 ${uy + 11} H30 M-12 ${uy + 19} H30`} w={2} order={k + 2} color="var(--ink-2)" />
          </g>
        );
      })}
      <Ink d="M-40 100 V110 M40 100 V110" order={6} />
      {label && (
        <Label x={0} y={150}>
          {label}
        </Label>
      )}
    </g>
  );
}
