import { deck, type SlideDef } from "@/lib/deck";
import {
  clampPos,
  firstPos,
  lastPos,
  nextPos,
  prevPos,
  relation,
  samePos,
  slideFromPath,
  type Pos,
} from "@/lib/nav";

/**
 * The deck's single source of truth, kept outside React so that keyboard,
 * clicker, BroadcastChannel and URL all drive the same state machine. React
 * reads it through useSyncExternalStore (see DeckProvider).
 */

export type Blank = "none" | "black" | "white";
export type Role = "audience" | "presenter";

export type DeckState = {
  slide: number;
  step: number;
  direction: 1 | -1;
  /** Render the end state of `step` with no movement (URL load, jump, flush). */
  instant: boolean;
  /** Change slides without the cross-fade (URL load, G-jump, Home/End). */
  cut: boolean;
  /** Bumped to remount the slide: used to snap a running animation to its end. */
  epoch: number;
  short: boolean;
  blank: Blank;
  /** Digits typed after G, or null when not jumping. */
  jump: string | null;
};

type Msg =
  | { type: "goto"; slide: number; step: number; sender: string }
  | { type: "mode"; short: boolean; sender: string }
  | { type: "blank"; blank: Blank; sender: string }
  | { type: "restart"; sender: string }
  | { type: "hello"; sender: string }
  | {
      type: "sync";
      slide: number;
      step: number;
      short: boolean;
      blank: Blank;
      sender: string;
    };

/** §9: a step's animation finishes within ~2.5 s. A press inside that window
 *  first snaps the running step to its end state, then animates the next. */
const BUSY_MS = 2500;
const JUMP_TIMEOUT_MS = 4000;

export function initialState(slide: number): DeckState {
  return {
    slide,
    step: 0,
    direction: 1,
    instant: true,
    cut: true,
    epoch: 0,
    short: false,
    blank: "none",
    jump: null,
  };
}

function randomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `w${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

export class DeckController {
  readonly role: Role;
  readonly slides: readonly SlideDef[];
  private state: DeckState;
  private readonly listeners = new Set<() => void>();
  private readonly sender = randomId();
  private channel: BroadcastChannel | null = null;
  private attached = 0;
  private lastAnimatedAt = -Infinity;
  private frame = 0;
  private pending: { pos: Pos; direction: 1 | -1 } | null = null;
  private jumpTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(role: Role, slides: readonly SlideDef[]) {
    this.role = role;
    this.slides = slides;
    this.state = initialState(0);

    if (typeof window === "undefined") return;
    const query = new URLSearchParams(window.location.search);
    const short = query.get("mode") === "short";

    if (role === "audience") {
      const fromPath = slideFromPath(window.location.pathname) ?? 0;
      const pos = clampPos(slides, { slide: fromPath, step: Number(query.get("step") ?? 0) });
      // The server pre-rendered step 0; if we start elsewhere, remount (epoch 1)
      // so the slide mounts directly in its end state instead of animating.
      this.state = { ...initialState(pos.slide), step: pos.step, short, epoch: pos.step ? 1 : 0 };
    } else {
      this.state = { ...this.state, short };
    }
  }

  // ── store API ──────────────────────────────────────────────────────────

  getState = (): DeckState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Called from an effect: opens the channel and normalises the URL. */
  attach(): () => void {
    this.attached++;
    if (this.attached === 1) {
      if (typeof BroadcastChannel !== "undefined") {
        this.channel = new BroadcastChannel("deck");
        this.channel.onmessage = (e: MessageEvent<Msg>) => this.receive(e.data);
      }
      if (this.role === "audience") this.syncUrl();
      else this.post({ type: "hello" });
    }
    return () => {
      this.attached--;
      if (this.attached === 0) {
        this.channel?.close();
        this.channel = null;
        this.cancelPending();
      }
    };
  }

  get current(): SlideDef {
    return this.slides[this.state.slide];
  }

  // ── navigation ─────────────────────────────────────────────────────────

  /** The position we are heading to (may be one frame ahead of `state`). */
  private get pos(): Pos {
    return this.pending ? this.pending.pos : { slide: this.state.slide, step: this.state.step };
  }

  next(): void {
    if (this.state.blank !== "none") return this.setBlank("none");
    const target = nextPos(this.slides, this.pos, this.state.short);
    if (target) this.move(target, 1, true);
  }

  prev(): void {
    if (this.state.blank !== "none") return this.setBlank("none");
    const target = prevPos(this.slides, this.pos, this.state.short);
    if (target) this.move(target, -1, true);
  }

  first(): void {
    this.jumpTo(firstPos(this.slides, this.state.short), true);
  }

  last(): void {
    this.jumpTo(lastPos(this.slides, this.state.short), true);
  }

  /** Replay the current slide from step 0 (only the autoplay intro uses it). */
  restart(broadcast = true): void {
    if (!this.current.autoplay) return;
    this.cancelPending();
    this.commit({
      step: 0,
      instant: false,
      cut: true,
      direction: 1,
      epoch: this.state.epoch + 1,
    });
    if (broadcast) this.post({ type: "restart" });
  }

  /** Animated move to an adjacent position. */
  private move(target: Pos, direction: 1 | -1, broadcast: boolean): void {
    const from = this.pos; // read before cancelling: includes any pending target
    const busy = this.pending !== null || performance.now() - this.lastAnimatedAt < BUSY_MS;
    this.cancelPending();

    if (target.slide !== from.slide) {
      // Crossing slides: the outgoing slide fades out, the new one mounts.
      // Going back lands on the previous slide's last step, already complete.
      this.commit({
        slide: target.slide,
        step: target.step,
        direction,
        instant: direction === -1,
        cut: false,
      });
    } else if (busy) {
      // 1) Snap whatever is running to the end state of `from` (remount, instant)…
      this.commit(
        { slide: from.slide, step: from.step, instant: true, epoch: this.state.epoch + 1 },
        false,
      );
      // 2) …and animate to the target two frames later, once that has painted.
      this.pending = { pos: target, direction };
      this.syncUrl();
      this.frame = requestAnimationFrame(() => {
        this.frame = requestAnimationFrame(() => {
          this.frame = 0;
          const p = this.pending;
          this.pending = null;
          if (p) {
            this.commit({
              slide: p.pos.slide,
              step: p.pos.step,
              direction: p.direction,
              instant: false,
              cut: false,
            });
          }
        });
      });
    } else {
      this.commit({ slide: target.slide, step: target.step, direction, instant: false, cut: false });
    }

    this.lastAnimatedAt = performance.now();
    if (broadcast) this.post({ type: "goto", slide: target.slide, step: target.step });
  }

  /** Jump without animation (URL, G, Home/End, remote non-adjacent). */
  jumpTo(target: Pos, broadcast: boolean): void {
    const pos = clampPos(this.slides, target);
    if (samePos(pos, this.pos) && this.pending === null && this.state.instant) return;
    this.cancelPending();
    this.lastAnimatedAt = -Infinity;
    this.commit({
      slide: pos.slide,
      step: pos.step,
      direction: pos.slide >= this.state.slide ? 1 : -1,
      instant: true,
      cut: true,
      epoch: this.state.epoch + 1,
    });
    if (broadcast) this.post({ type: "goto", slide: pos.slide, step: pos.step });
  }

  /** Drop a scheduled animated step (the caller commits what comes next). */
  private cancelPending(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.pending = null;
  }

  // ── modes ──────────────────────────────────────────────────────────────

  toggleShort(): void {
    this.setShort(!this.state.short, true);
  }

  private setShort(short: boolean, broadcast: boolean): void {
    if (short === this.state.short) return;
    this.commit({ short });
    if (broadcast) this.post({ type: "mode", short });
  }

  toggleBlank(kind: Exclude<Blank, "none">): void {
    this.setBlank(this.state.blank === kind ? "none" : kind);
  }

  setBlank(blank: Blank, broadcast = true): void {
    if (blank === this.state.blank) return;
    this.commit({ blank }, false);
    if (broadcast) this.post({ type: "blank", blank });
  }

  // ── G + digits + Enter ────────────────────────────────────────────────

  jumpStart(): void {
    this.commit({ jump: "" }, false);
    this.armJumpTimer();
  }

  jumpKey(key: string): void {
    const buf = this.state.jump;
    if (buf === null) return;
    if (/^\d$/.test(key) && buf.length < 3) {
      this.commit({ jump: buf + key }, false);
      this.armJumpTimer();
    } else if (key === "Backspace") {
      this.commit({ jump: buf.slice(0, -1) }, false);
      this.armJumpTimer();
    } else if (key === "Enter") {
      this.jumpCancel();
      if (buf !== "") this.jumpTo({ slide: Number(buf), step: 0 }, true);
    } else {
      this.jumpCancel();
    }
  }

  jumpCancel(): void {
    if (this.jumpTimer) clearTimeout(this.jumpTimer);
    this.jumpTimer = null;
    if (this.state.jump !== null) this.commit({ jump: null }, false);
  }

  private armJumpTimer(): void {
    if (this.jumpTimer) clearTimeout(this.jumpTimer);
    this.jumpTimer = setTimeout(() => this.jumpCancel(), JUMP_TIMEOUT_MS);
  }

  // ── output ─────────────────────────────────────────────────────────────

  private commit(patch: Partial<DeckState>, url = true): void {
    this.state = { ...this.state, ...patch };
    if (url) this.syncUrl();
    for (const l of this.listeners) l();
  }

  private syncUrl(): void {
    if (this.role !== "audience" || typeof window === "undefined" || !this.attached) return;
    const { slide, step } = this.pos;
    const url = `/${slide}?step=${step}${this.state.short ? "&mode=short" : ""}`;
    if (url !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", url);
    }
  }

  private post(msg: Record<string, unknown> & { type: Msg["type"] }): void {
    this.channel?.postMessage({ ...msg, sender: this.sender });
  }

  private receive(msg: Msg): void {
    if (!msg || msg.sender === this.sender) return;
    switch (msg.type) {
      case "goto": {
        const target = clampPos(this.slides, msg);
        const rel = relation(this.slides, this.pos, target, this.state.short);
        if (rel !== 0) this.move(target, rel, false);
        else if (!samePos(target, this.pos)) this.jumpTo(target, false);
        break;
      }
      case "mode":
        this.setShort(msg.short, false);
        break;
      case "blank":
        this.setBlank(msg.blank, false);
        break;
      case "restart":
        this.restart(false);
        break;
      case "hello":
        if (this.role === "audience") {
          const { slide, step } = this.pos;
          this.post({ type: "sync", slide, step, short: this.state.short, blank: this.state.blank });
        }
        break;
      case "sync":
        this.setShort(msg.short, false);
        this.setBlank(msg.blank, false);
        this.jumpTo({ slide: msg.slide, step: msg.step }, false);
        break;
    }
  }
}

const controllers: Partial<Record<Role, DeckController>> = {};

/** One controller per window and role (client only). */
export function getController(role: Role): DeckController {
  return (controllers[role] ??= new DeckController(role, deck));
}
