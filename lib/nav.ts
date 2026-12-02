/**
 * Pure navigation over the deck. No React, no DOM, so it is unit-tested.
 * Slide indexes are always indexes into the FULL deck (they are what the URL
 * shows); short mode only changes which slides next/prev visit.
 */

export type NavSlide = { readonly steps: number; readonly core: boolean };
export type Pos = { slide: number; step: number };

export function isVisible(
  slides: readonly NavSlide[],
  index: number,
  short: boolean,
  current?: number,
): boolean {
  return !short || slides[index].core || index === current;
}

/** Slides shown in this mode. The current slide always counts, even if it is
 *  optional and you jumped to it directly. */
export function visibleIndexes(
  slides: readonly NavSlide[],
  short: boolean,
  current?: number,
): number[] {
  const out: number[] = [];
  for (let i = 0; i < slides.length; i++) {
    if (isVisible(slides, i, short, current)) out.push(i);
  }
  return out;
}

export function clampPos(slides: readonly NavSlide[], pos: Pos): Pos {
  const slide = Math.min(Math.max(0, Math.trunc(pos.slide) || 0), slides.length - 1);
  const maxStep = slides[slide].steps - 1;
  const step = Math.min(Math.max(0, Math.trunc(pos.step) || 0), maxStep);
  return { slide, step };
}

export function nextPos(slides: readonly NavSlide[], pos: Pos, short: boolean): Pos | null {
  if (pos.step < slides[pos.slide].steps - 1) return { slide: pos.slide, step: pos.step + 1 };
  for (let i = pos.slide + 1; i < slides.length; i++) {
    if (isVisible(slides, i, short)) return { slide: i, step: 0 };
  }
  return null;
}

/** Going back from step 0 lands on the LAST step of the previous slide. */
export function prevPos(slides: readonly NavSlide[], pos: Pos, short: boolean): Pos | null {
  if (pos.step > 0) return { slide: pos.slide, step: pos.step - 1 };
  for (let i = pos.slide - 1; i >= 0; i--) {
    if (isVisible(slides, i, short)) return { slide: i, step: slides[i].steps - 1 };
  }
  return null;
}

export function firstPos(slides: readonly NavSlide[], short: boolean): Pos {
  const i = visibleIndexes(slides, short)[0] ?? 0;
  return { slide: i, step: 0 };
}

export function lastPos(slides: readonly NavSlide[], short: boolean): Pos {
  const v = visibleIndexes(slides, short);
  return { slide: v[v.length - 1] ?? slides.length - 1, step: 0 };
}

export function samePos(a: Pos, b: Pos): boolean {
  return a.slide === b.slide && a.step === b.step;
}

/** +1 if `to` is the next position after `from`, -1 if the previous, else 0. */
export function relation(
  slides: readonly NavSlide[],
  from: Pos,
  to: Pos,
  short: boolean,
): 1 | -1 | 0 {
  const n = nextPos(slides, from, short);
  if (n && samePos(n, to)) return 1;
  const p = prevPos(slides, from, short);
  if (p && samePos(p, to)) return -1;
  return 0;
}

/** Parse "/7" or "/7/" → 7. Anything else (e.g. "/") → null. */
export function slideFromPath(pathname: string): number | null {
  const m = /^\/(\d{1,3})\/?$/.exec(pathname);
  return m ? Number(m[1]) : null;
}

/** "Speaker sections": runs of consecutive visible slides with the same speaker. */
export function sectionIndex<T extends NavSlide & { speaker: string }>(
  slides: readonly T[],
  index: number,
  short: boolean,
): number {
  let section = -1;
  let prev: string | null = null;
  for (const i of visibleIndexes(slides, short, index)) {
    if (slides[i].speaker !== prev) {
      section++;
      prev = slides[i].speaker;
    }
    if (i === index) return section;
  }
  return section;
}
