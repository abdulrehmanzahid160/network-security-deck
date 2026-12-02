import { describe, expect, it } from "vitest";
import {
  clampPos,
  firstPos,
  lastPos,
  nextPos,
  prevPos,
  relation,
  sectionIndex,
  slideFromPath,
  visibleIndexes,
} from "./nav";

// A small deck shaped like the real one: optional slides in the middle.
const slides = [
  { steps: 1, core: true, speaker: "Abdul" }, // 0
  { steps: 3, core: true, speaker: "Abdul" }, // 1
  { steps: 2, core: false, speaker: "Abdul" }, // 2 optional
  { steps: 1, core: true, speaker: "Both" }, // 3
  { steps: 2, core: true, speaker: "Abid" }, // 4
  { steps: 1, core: false, speaker: "Abid" }, // 5 optional, last-but-one
  { steps: 1, core: true, speaker: "Both" }, // 6
] as const;

describe("nextPos / prevPos", () => {
  it("steps within a slide, then moves to step 0 of the next slide", () => {
    expect(nextPos(slides, { slide: 1, step: 0 }, false)).toEqual({ slide: 1, step: 1 });
    expect(nextPos(slides, { slide: 1, step: 2 }, false)).toEqual({ slide: 2, step: 0 });
  });

  it("going back from step 0 lands on the last step of the previous slide", () => {
    expect(prevPos(slides, { slide: 2, step: 0 }, false)).toEqual({ slide: 1, step: 2 });
    expect(prevPos(slides, { slide: 1, step: 2 }, false)).toEqual({ slide: 1, step: 1 });
  });

  it("stops at both ends", () => {
    expect(prevPos(slides, { slide: 0, step: 0 }, false)).toBeNull();
    expect(nextPos(slides, { slide: 6, step: 0 }, false)).toBeNull();
  });

  it("short mode skips optional slides in both directions", () => {
    expect(nextPos(slides, { slide: 1, step: 2 }, true)).toEqual({ slide: 3, step: 0 });
    expect(prevPos(slides, { slide: 3, step: 0 }, true)).toEqual({ slide: 1, step: 2 });
    expect(nextPos(slides, { slide: 4, step: 1 }, true)).toEqual({ slide: 6, step: 0 });
  });

  it("short mode still steps through an optional slide you are already on", () => {
    expect(nextPos(slides, { slide: 2, step: 0 }, true)).toEqual({ slide: 2, step: 1 });
    expect(nextPos(slides, { slide: 2, step: 1 }, true)).toEqual({ slide: 3, step: 0 });
  });
});

describe("first / last / clamp", () => {
  it("Home and End go to the first and last visible slide at step 0", () => {
    expect(firstPos(slides, false)).toEqual({ slide: 0, step: 0 });
    expect(lastPos(slides, false)).toEqual({ slide: 6, step: 0 });
    expect(lastPos(slides, true)).toEqual({ slide: 6, step: 0 });
  });

  it("clamps bad URL input instead of crashing", () => {
    expect(clampPos(slides, { slide: 99, step: 5 })).toEqual({ slide: 6, step: 0 });
    expect(clampPos(slides, { slide: -3, step: -1 })).toEqual({ slide: 0, step: 0 });
    expect(clampPos(slides, { slide: 1, step: 7 })).toEqual({ slide: 1, step: 2 });
    expect(clampPos(slides, { slide: Number.NaN, step: Number.NaN })).toEqual({ slide: 0, step: 0 });
  });
});

describe("relation (used to decide animate vs jump for synced windows)", () => {
  it("detects adjacent forward and backward moves", () => {
    expect(relation(slides, { slide: 1, step: 0 }, { slide: 1, step: 1 }, false)).toBe(1);
    expect(relation(slides, { slide: 2, step: 0 }, { slide: 1, step: 2 }, false)).toBe(-1);
    expect(relation(slides, { slide: 0, step: 0 }, { slide: 4, step: 0 }, false)).toBe(0);
  });

  it("respects short mode", () => {
    expect(relation(slides, { slide: 1, step: 2 }, { slide: 3, step: 0 }, true)).toBe(1);
    expect(relation(slides, { slide: 1, step: 2 }, { slide: 3, step: 0 }, false)).toBe(0);
  });
});

describe("visibleIndexes and sections", () => {
  it("lists visible slides, keeping the current one even if optional", () => {
    expect(visibleIndexes(slides, false)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(visibleIndexes(slides, true)).toEqual([0, 1, 3, 4, 6]);
    expect(visibleIndexes(slides, true, 5)).toEqual([0, 1, 3, 4, 5, 6]);
  });

  it("groups consecutive slides by speaker into sections", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => sectionIndex(slides, i, false))).toEqual([
      0, 0, 0, 1, 2, 2, 3,
    ]);
  });
});

describe("slideFromPath", () => {
  it("parses slide routes and rejects others", () => {
    expect(slideFromPath("/7")).toBe(7);
    expect(slideFromPath("/12/")).toBe(12);
    expect(slideFromPath("/")).toBeNull();
    expect(slideFromPath("/presenter")).toBeNull();
  });
});
