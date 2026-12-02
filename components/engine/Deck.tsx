"use client";

import { useEffect } from "react";
import { BlackScreen } from "./BlackScreen";
import { DeckProvider, useDeck } from "./DeckProvider";
import { FullscreenHint, JumpIndicator } from "./FullscreenHint";
import { Prefetcher } from "./Prefetcher";
import { ProgressBar } from "./ProgressBar";
import { SlideView } from "./SlideView";
import { Stage } from "./Stage";
import { useKeyboard } from "./useKeyboard";

/** The audience screen: what the projector shows. */
export function Deck({ initialSlide }: { initialSlide: number }) {
  return (
    <DeckProvider role="audience" initialSlide={initialSlide}>
      <AudienceView />
    </DeckProvider>
  );
}

function AudienceView() {
  const { controller, state } = useDeck();
  useKeyboard(controller);

  useEffect(() => {
    // The client now shows the right step; un-hide (see globals.css).
    document.documentElement.removeAttribute("data-deck-wait");
  }, []);

  return (
    <>
      <Stage fit="window" onAdvance={() => controller?.next()}>
        <div className="stage-content absolute inset-0">
          <SlideView state={state} />
        </div>
        <ProgressBar slide={state.slide} step={state.step} short={state.short} instant={state.cut} />
        <FullscreenHint show={state.slide === 0} />
        <JumpIndicator jump={state.jump} />
      </Stage>
      <BlackScreen blank={state.blank} onDismiss={() => controller?.setBlank("none")} />
      <Prefetcher />
    </>
  );
}
