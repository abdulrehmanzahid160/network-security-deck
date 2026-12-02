"use client";

import { createContext, use } from "react";
import type { SlideDef } from "@/lib/deck";

/** What a slide component can know about where it is being drawn. */
export type SlideContextValue = {
  index: number;
  def: SlideDef;
  /** true in the presenter's "next" preview: hold still, no sound. */
  preview: boolean;
};

export const SlideContext = createContext<SlideContextValue | null>(null);

export function useSlide(): SlideContextValue {
  const ctx = use(SlideContext);
  if (!ctx) throw new Error("useSlide must be used inside a slide");
  return ctx;
}
