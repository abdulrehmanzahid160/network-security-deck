"use client";

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  getController,
  initialState,
  type DeckController,
  type DeckState,
  type Role,
} from "./controller";

type DeckContextValue = {
  role: Role;
  /** null only while rendering on the server */
  controller: DeckController | null;
  state: DeckState;
};

const DeckContext = createContext<DeckContextValue | null>(null);

const noopSubscribe = () => () => {};

export function DeckProvider({
  role,
  initialSlide,
  children,
}: {
  role: Role;
  initialSlide: number;
  children: ReactNode;
}) {
  const controller = useMemo(
    () => (typeof window === "undefined" ? null : getController(role)),
    [role],
  );
  const [serverState] = useState(() => initialState(initialSlide));
  const state = useSyncExternalStore(
    controller ? controller.subscribe : noopSubscribe,
    controller ? controller.getState : () => serverState,
    () => serverState,
  );

  useEffect(() => controller?.attach(), [controller]);

  return <DeckContext value={{ role, controller, state }}>{children}</DeckContext>;
}

export function useDeck(): DeckContextValue {
  const ctx = use(DeckContext);
  if (!ctx) throw new Error("useDeck must be used inside <DeckProvider>");
  return ctx;
}
