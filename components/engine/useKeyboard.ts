"use client";

import { useEffect } from "react";
import type { DeckController } from "./controller";

export function toggleFullscreen(): void {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

export function openPresenter(short: boolean): void {
  window.open(
    `/presenter${short ? "?mode=short" : ""}`,
    "deck-presenter",
    "popup=yes,width=1440,height=900",
  );
}

/**
 * §6.4 key map. Works with USB clickers (PageUp / PageDown, and "." or B for
 * black). Keys typed into an input (the simulator) are left alone, except
 * Escape, which leaves the input.
 */
export function useKeyboard(controller: DeckController | null): void {
  useEffect(() => {
    if (!controller) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;

      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) {
        if (e.key === "Escape") target.blur();
        return;
      }
      // Leave browser shortcuts (Ctrl+R, Alt+Tab, …) alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (controller.getState().jump !== null) {
        controller.jumpKey(e.key);
        e.preventDefault();
        return;
      }

      switch (e.key) {
        case "ArrowRight":
        case " ":
        case "PageDown":
        case "Enter":
          controller.next();
          break;
        case "ArrowLeft":
        case "PageUp":
        case "Backspace":
          controller.prev();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "b":
        case "B":
        case ".":
          controller.toggleBlank("black");
          break;
        case "w":
        case "W":
          controller.toggleBlank("white");
          break;
        case "p":
        case "P":
          if (controller.role === "audience") openPresenter(controller.getState().short);
          break;
        case "g":
        case "G":
          controller.jumpStart();
          break;
        case "Home":
          controller.first();
          break;
        case "End":
          controller.last();
          break;
        case "s":
        case "S":
          controller.toggleShort();
          break;
        case "r":
        case "R":
          controller.restart();
          break;
        default:
          return;
      }
      e.preventDefault();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [controller]);
}
