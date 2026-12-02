"use client";

import { motion } from "motion/react";
import { Headline } from "@/components/visuals/Caption";
import type { SlideProps } from "@/lib/deck";
import { hash01 } from "@/lib/geometry";
import { ease, tr } from "@/lib/motion";
import { MapBackdrop, Svg } from "./shared";

// The question block, centre-left (stage coordinates, used to keep glyphs clear of it).
const TEXT = { x: 200, y: 366, w: 1180, h: 350 };

type Glyph = { x: number; y: number; rot: number; size: number; order: number };

/** ~30 Wi‑Fi glyphs on a loose ring around the question, pushed clear of the text. */
function ringGlyphs(): Glyph[] {
  const n = 30;
  const cx = 820;
  const cy = 540;
  const out: Glyph[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (hash01(i + 7) - 0.5) * 0.18;
    let rx = 760 + (hash01(i + 31) - 0.5) * 120;
    let ry = 410 + (hash01(i + 53) - 0.5) * 90;
    let x = cx + Math.cos(a) * rx;
    let y = cy + Math.sin(a) * ry;
    // push outward until the glyph clears the text block (with a margin)
    for (let k = 0; k < 20 && hitsText(x, y); k++) {
      rx += 24;
      ry += 16;
      x = cx + Math.cos(a) * rx;
      y = cy + Math.sin(a) * ry;
    }
    out.push({
      x: Math.min(1850, Math.max(70, x)),
      y: Math.min(985, Math.max(80, y)),
      rot: (hash01(i + 97) - 0.5) * 26,
      size: 0.85 + hash01(i + 13) * 0.35,
      order: Math.floor(hash01(i + 211) * 1000),
    });
  }
  // a shuffled (but fixed) order makes them pop up like hands across a room
  const sorted = [...out].sort((p, q) => p.order - q.order);
  return out.map((g) => ({ ...g, order: sorted.indexOf(g) }));
}

function hitsText(x: number, y: number): boolean {
  const m = 46;
  return x > TEXT.x - m && x < TEXT.x + TEXT.w + m && y > TEXT.y - m && y < TEXT.y + TEXT.h + m;
}

const GLYPHS = ringGlyphs();

/** A hand-drawn Wi‑Fi mark: a dot and three arcs. */
function WifiGlyph() {
  const arc = (r: number) => {
    const c = Math.cos(Math.PI / 4) * r;
    return `M${-c} ${14 - c} A${r} ${r} 0 0 1 ${c} ${14 - c}`;
  };
  return (
    <g>
      <circle cx={0} cy={14} r={5} fill="var(--ink)" />
      <path
        d={`${arc(14)} ${arc(27)} ${arc(40)}`}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>
  );
}

/** S01 — "How many of you were on Wi‑Fi in the last hour?" then hands go up. */
export function S01Wifi({ step, instant }: SlideProps) {
  return (
    <div className="absolute inset-0">
      <MapBackdrop instant={instant} opacity={0.25} />

      <Svg>
        {GLYPHS.map((g, i) => (
          <g key={i} transform={`translate(${g.x} ${g.y})`}>
            <motion.g
              initial={instant ? false : { opacity: 0, y: 34, scale: 0.6 }}
              animate={step >= 1 ? { opacity: 1, y: 0, scale: g.size } : { opacity: 0, y: 34, scale: 0.6 }}
              transition={tr(instant, {
                duration: 0.5,
                delay: step >= 1 ? g.order * 0.045 : 0,
                ease: ease.out,
              })}
            >
              <g transform={`rotate(${g.rot})`}>
                <WifiGlyph />
              </g>
            </motion.g>
          </g>
        ))}
      </Svg>

      <div className="absolute" style={{ left: TEXT.x, top: TEXT.y, width: TEXT.w }}>
        <Headline lines={["How many of you", "were on Wi-Fi", "in the last hour?"]} size={110} instant={instant} />
      </div>
    </div>
  );
}
