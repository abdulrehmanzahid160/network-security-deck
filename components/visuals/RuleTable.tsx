"use client";

import { motion } from "motion/react";
import { dur, ease, tr } from "@/lib/motion";
import { Verdict } from "./Verdict";

export type Rule = {
  id: string;
  action: "ALLOW" | "DENY";
  proto: string;
  port: string;
  note?: string;
};

/**
 * One pass of the firewall down the rule list: the highlight bar visits
 * `visit` (row positions) one after another; every visited row except the
 * last shows a brief dash (no match); the last one pulses once (match).
 */
export type Scan = { key: string | number; visit: number[]; delay: number; per?: number };

export const RULE_ROW = 72;

const COLS = "grid-cols-[64px_230px_150px_130px_190px]";

/** §5.5 RuleTable, mono 36 px. Rows are positioned by index so a reorder slides. */
export function RuleTable({
  x,
  y,
  rules,
  scan,
  instant = false,
  show = true,
  delay = 0,
}: {
  x: number;
  y: number;
  rules: Rule[];
  scan?: Scan | null;
  instant?: boolean;
  show?: boolean;
  delay?: number;
}) {
  const per = scan?.per ?? 0.42;
  const last = scan ? scan.visit[scan.visit.length - 1] : -1;
  const visitTimes = scan ? scan.visit.map((_, i) => scan.delay + i * per) : [];

  return (
    <motion.div
      className="absolute font-mono"
      style={{ left: x, top: y, width: 764 }}
      initial={instant ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: show ? 1 : 0, y: show ? 0 : 12 }}
      transition={tr(instant, { duration: dur.base, delay, ease: ease.out })}
    >
      <div className={`grid ${COLS} items-center border-b-[3px] border-ink pb-2 text-[26px] font-semibold text-ink-2`}>
        <span>#</span>
        <span>ACTION</span>
        <span>PROTO</span>
        <span>PORT</span>
        <span />
      </div>

      <div className="relative" style={{ height: rules.length * RULE_ROW }}>
        {scan && (
          <motion.div
            key={scan.key}
            className="absolute inset-x-[-12px] rounded-[10px] border-[3px] border-ink"
            style={{ height: RULE_ROW - 8, top: 4 }}
            initial={instant ? false : { opacity: 0, y: scan.visit[0] * RULE_ROW }}
            animate={{ opacity: 1, y: scan.visit.map((r) => r * RULE_ROW) }}
            transition={tr(instant, {
              opacity: { duration: 0.2, delay: scan.delay },
              y: {
                duration: Math.max(0.01, (scan.visit.length - 1) * per),
                delay: scan.delay,
                ease: "linear",
                times: scan.visit.length > 1 ? scan.visit.map((_, i) => i / (scan.visit.length - 1)) : undefined,
              },
            })}
          />
        )}

        {rules.map((rule, i) => (
          <motion.div
            key={rule.id}
            className={`absolute inset-x-0 grid ${COLS} items-center text-[36px]`}
            style={{ height: RULE_ROW }}
            initial={false}
            animate={{ y: i * RULE_ROW }}
            transition={tr(instant, { duration: dur.base, ease: ease.inOut })}
          >
            {/* single pulse when this row is the match */}
            {scan && i === last && !instant && (
              <motion.span
                key={`pulse-${scan.key}`}
                className={`absolute inset-x-[-12px] inset-y-[4px] -z-10 rounded-[10px] ${
                  rule.action === "ALLOW" ? "bg-safe-bg" : "bg-atk-bg"
                }`}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.5, delay: visitTimes[visitTimes.length - 1] + 0.1, times: [0, 0.35, 1] }}
              />
            )}
            <span className="font-semibold">{i + 1}</span>
            <span>
              <Verdict action={rule.action} size={32} />
            </span>
            <span>{rule.proto}</span>
            <span>{rule.port}</span>
            <span className="relative text-[26px] text-ink-2">
              {rule.note}
              {scan && scan.visit.slice(0, -1).includes(i) && !instant && (
                <motion.span
                  key={`dash-${scan.key}`}
                  className="absolute top-1/2 left-[118px] h-[4px] w-[26px] -translate-y-1/2 rounded-full bg-ink-2"
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: [0, 1, 1, 0], scaleX: [0, 1, 1, 1] }}
                  transition={{
                    duration: 1.1,
                    delay: visitTimes[scan.visit.indexOf(i)] + 0.08,
                    times: [0, 0.15, 0.7, 1],
                  }}
                />
              )}
            </span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
