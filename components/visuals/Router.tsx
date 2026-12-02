"use client";

import { rectPath } from "@/lib/geometry";
import { Fill, Ink, Label } from "./ink";

/** Low box with 3 status dots and two short antennas. Origin = centre of the box. */
export function Router({ x, y, label }: { x: number; y: number; label?: string }) {
  const box = rectPath(-62, -26, 124, 52, 10);
  return (
    <g transform={`translate(${x} ${y})`}>
      <Ink d="M-38 -26 L-46 -64 M38 -26 L46 -64" order={2} />
      <Ink d="M-46 -64 h0.1 M46 -64 h0.1" w={9} order={3} />
      <Fill d={box} fill="var(--paper)" />
      <Fill d={box} />
      <Ink d={box} />
      <Ink d="M-40 0 h0.1 M-24 0 h0.1 M-8 0 h0.1" w={8} order={2} />
      <Ink d="M14 -8 H44 M14 8 H44" w={2} order={3} color="var(--ink-2)" />
      {label && (
        <Label x={0} y={66}>
          {label}
        </Label>
      )}
    </g>
  );
}
