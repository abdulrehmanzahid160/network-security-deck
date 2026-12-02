"use client";

import { Fill, Ink, Label } from "./ink";

/** A circle with a meridian ellipse and an equator: one machine "out there". Origin = centre. */
export function InternetNode({
  x,
  y,
  r = 38,
  label,
  faint = false,
}: {
  x: number;
  y: number;
  r?: number;
  label?: string;
  faint?: boolean;
}) {
  const color = faint ? "var(--line)" : "var(--ink)";
  const circle = `M${-r} 0 A${r} ${r} 0 1 0 ${r} 0 A${r} ${r} 0 1 0 ${-r} 0`;
  const rx = r * 0.42;
  const meridian = `M0 ${-r} A${rx} ${r} 0 1 0 0 ${r} A${rx} ${r} 0 1 0 0 ${-r}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Fill d={circle} fill="var(--paper)" />
      <Ink d={circle} color={color} w={faint ? 2 : 3} />
      <Ink d={meridian} color={color} w={2} order={1} />
      <Ink d={`M${-r} 0 H${r}`} color={color} w={2} order={2} />
      {label && (
        <Label x={0} y={r + 40}>
          {label}
        </Label>
      )}
    </g>
  );
}
