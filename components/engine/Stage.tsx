"use client";

import { MotionConfig } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";

type Box = { scale: number; left: number; top: number };

/**
 * The 1920×1080 drawing surface (§5.6), letterboxed on paper.
 *
 * fit="window": scale comes from CSS variables that the inline script in
 *   app/layout.tsx sets before first paint, so there is no layout jump.
 * fit="container": scale is measured from the parent (presenter previews).
 */
export function Stage({
  fit = "window",
  onAdvance,
  children,
}: {
  fit?: "window" | "container";
  onAdvance?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (fit !== "container" || !el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const scale = Math.min(width / 1920, height / 1080);
      setBox({
        scale,
        left: Math.round((width - 1920 * scale) / 2),
        top: Math.round((height - 1080 * scale) / 2),
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  let style: CSSProperties | undefined;
  if (fit === "container") {
    style = box
      ? ({
          "--stage-scale": box.scale,
          "--stage-left": `${box.left}px`,
          "--stage-top": `${box.top}px`,
        } as CSSProperties)
      : { visibility: "hidden" };
  }

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!onAdvance || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select, button, a, [data-no-advance]")) return;
    onAdvance();
  };

  return (
    <div ref={ref} className="stage-viewport" data-fit={fit} style={style} onClick={onClick}>
      <div className="stage-grid" aria-hidden />
      <div className="stage-frame">
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </div>
    </div>
  );
}
