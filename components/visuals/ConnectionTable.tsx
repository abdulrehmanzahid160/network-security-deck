"use client";

import { motion } from "motion/react";
import { dur, ease, tr } from "@/lib/motion";

export type Connection = { inside: string; outside: string; state: string };

const ROW = 64;
const COLS = "grid-cols-[400px_360px_280px]";

/**
 * §5.5 ConnectionTable: the firewall's memory of conversations.
 *  - `writeAt`: rows from this index on "write themselves" (clip from the left)
 *  - `highlight`: row index outlined (a reply matched it)
 *  - `dashAt`: every row shows a brief dash (nothing matched)
 */
export function ConnectionTable({
  x,
  y,
  rows,
  writeDelay = 0,
  writing = false,
  highlight = null,
  highlightDelay = 0,
  dash = false,
  dashDelay = 0,
  instant = false,
  show = true,
}: {
  x: number;
  y: number;
  rows: Connection[];
  writeDelay?: number;
  writing?: boolean;
  highlight?: number | null;
  highlightDelay?: number;
  dash?: boolean;
  dashDelay?: number;
  instant?: boolean;
  show?: boolean;
}) {
  return (
    <motion.div
      className="absolute font-mono"
      style={{ left: x, top: y, width: 1040 }}
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: show ? 1 : 0 }}
      transition={tr(instant, { duration: dur.base, ease: ease.out })}
    >
      <div className={`grid ${COLS} border-b-[3px] border-ink pb-2 text-[26px] font-semibold text-ink-2`}>
        <span>INSIDE</span>
        <span>OUTSIDE</span>
        <span>STATE</span>
      </div>
      <div className="relative" style={{ minHeight: ROW * Math.max(1, rows.length) }}>
        {rows.length === 0 && (
          <div className="flex items-center text-[28px] text-ink-2" style={{ height: ROW }}>
            (empty)
          </div>
        )}
        {rows.map((row, i) => (
          <div key={i} className={`relative grid ${COLS} items-center text-[32px]`} style={{ height: ROW }}>
            <motion.div
              className="absolute inset-x-[-12px] inset-y-[6px] rounded-[10px] border-[3px] border-ink bg-safe-bg"
              initial={false}
              animate={{ opacity: highlight === i ? 1 : 0 }}
              transition={tr(instant, { duration: dur.fast, delay: highlight === i ? highlightDelay : 0 })}
            />
            <motion.div
              className={`relative col-span-3 grid ${COLS} items-center`}
              initial={writing && !instant ? { clipPath: "inset(0 100% 0 0)" } : false}
              animate={{ clipPath: "inset(0 0% 0 0)" }}
              transition={tr(instant, { duration: 1.1, delay: writeDelay, ease: "linear" })}
            >
              <span>{row.inside}</span>
              <span>{row.outside}</span>
              <span className="font-semibold">{row.state}</span>
            </motion.div>
            {dash && !instant && (
              <motion.span
                className="absolute top-1/2 right-[-56px] h-[4px] w-[28px] -translate-y-1/2 rounded-full bg-ink-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 1, 0] }}
                transition={{ duration: 1.2, delay: dashDelay + i * 0.2, times: [0, 0.15, 0.75, 1] }}
              />
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
