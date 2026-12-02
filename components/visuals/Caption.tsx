"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { dur, ease, tr, wordStagger } from "@/lib/motion";

/**
 * A line whose words enter left to right (§5.4 wordStagger).
 * `mark` lets one word carry an ink underline/circle drawn by the caller.
 */
export function Words({
  text,
  show = true,
  instant = false,
  delay = 0,
  stagger = wordStagger,
  className,
}: {
  text: string;
  show?: boolean;
  instant?: boolean;
  delay?: number;
  stagger?: number;
  className?: string;
}) {
  const words = text.split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((word, i) => (
        <span key={i} aria-hidden>
          <motion.span
            className="inline-block"
            initial={instant ? false : { opacity: 0, y: 14 }}
            animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            transition={tr(instant, {
              duration: dur.base,
              delay: show ? delay + i * stagger : 0,
              ease: ease.out,
            })}
          >
            {word}
          </motion.span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

/**
 * §5.5 Caption: one line on clear paper, bottom-left inside the safe area.
 * Changing `text` fades the old line out and types the new one in.
 */
export function Caption({
  text,
  show = true,
  instant = false,
  delay = 0,
  children,
}: {
  text: string;
  show?: boolean;
  instant?: boolean;
  delay?: number;
  children?: ReactNode;
}) {
  return (
    <div className="pointer-events-none absolute bottom-[96px] left-[96px] max-w-[1400px] text-[44px] leading-[1.15] font-semibold text-ink">
      <AnimatePresence mode="wait" initial={false}>
        {show && (
          <motion.div
            key={text}
            exit={{ opacity: 0, transition: { duration: dur.fast * 0.7, ease: ease.in } }}
          >
            <Words text={text} instant={instant} delay={delay} />
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Big question / headline text (§5.3: 88–120 px, 700, line-height 1.05). */
export function Headline({
  lines,
  show = true,
  instant = false,
  delay = 0,
  size = 110,
  className = "",
}: {
  lines: string[];
  show?: boolean;
  instant?: boolean;
  delay?: number;
  size?: number;
  className?: string;
}) {
  const delays = lineDelays(lines, delay);
  return (
    <h1
      className={`font-bold tracking-[-0.015em] text-ink ${className}`}
      style={{ fontSize: size, lineHeight: 1.05 }}
    >
      {lines.map((line, i) => (
        <span key={i} className="block">
          <Words text={line} show={show} instant={instant} delay={delays[i]} />
        </span>
      ))}
    </h1>
  );
}

/** Each line starts after the previous line's words, plus a short breath. */
export function lineDelays(lines: string[], start = 0): number[] {
  const out: number[] = [];
  let words = 0;
  for (const line of lines) {
    out.push(start + words * wordStagger);
    words += line.split(" ").length + 3;
  }
  return out;
}
