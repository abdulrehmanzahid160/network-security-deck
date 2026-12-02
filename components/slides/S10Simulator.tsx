"use client";

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { useSlide } from "@/components/engine/SlideContext";
import { Firewall } from "@/components/visuals/Firewall";
import { Fill, Ink, Label, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Cross } from "@/components/visuals/marks";
import { Packet } from "@/components/visuals/Packet";
import { Verdict } from "@/components/visuals/Verdict";
import type { SlideProps } from "@/lib/deck";
import { rectPath, roundedPath, route, type Pt, type Route } from "@/lib/geometry";
import { dur, ease } from "@/lib/motion";
import { SIM_PERIOD, SIM_SCHEDULE, type SimPacket } from "@/lib/packets";
import { apply, decide, INITIAL, parse, type FwState, type Rule } from "@/lib/rules";
import { Svg } from "./shared";

/**
 * S10 — the live rule simulator (§10). Traffic from a fixed 12 s schedule
 * meets a firewall whose rules the presenter types in. Each packet is judged
 * by the CURRENT rules the moment it reaches the wall.
 */

// ── geometry (stage coordinates) ─────────────────────────────────────────

const V = 260; // px/s
const STOP = 64; // a judged packet's centre sits this far before the gate (wall face)
const CABLE_Y = 630;
const GATE_X = 520;
const GROUND = 560;
const DOOR_TOP = 410;
const DOOR_W = 64;
const DOOR_H = GROUND - DOOR_TOP;
const PORTS = [22, 53, 80, 443, 3389] as const;
const SERVICES = ["SSH", "DNS", "HTTP", "HTTPS", "RDP"] as const;
const doorX = (i: number) => 642 + i * 88;
const doorCx = (i: number) => doorX(i) + DOOR_W / 2;
const protoOf = (port: number): "tcp" | "udp" => (port === 53 ? "udp" : "tcp");

const NODES = [
  { x: 170, y: 480 },
  { x: 300, y: 630 },
  { x: 170, y: 780 },
] as const;

const LANES: Pt[][] = [
  [[208, 480], [370, 480], [440, CABLE_Y], [GATE_X, CABLE_Y]],
  [[338, CABLE_Y], [GATE_X, CABLE_Y]],
  [[208, 780], [370, 780], [440, CABLE_Y], [GATE_X, CABLE_Y]],
];

const LANE_ROUTES: Route[] = LANES.map((pts) => route(pts));

/** node → lane → gate → along the conduit → up into the door */
const FULL_ROUTES: Route[][] = LANES.map((pts) =>
  PORTS.map((_, i) => route([...pts, [doorCx(i), CABLE_Y], [doorCx(i), 520]])),
);

const portIndex = (port: number) => PORTS.indexOf(port as (typeof PORTS)[number]);

function geometryOf(p: SimPacket) {
  const lane = LANE_ROUTES[p.lane];
  const full = FULL_ROUTES[p.lane][Math.max(0, portIndex(p.port))];
  const lead = (lane.length - STOP) / V; // launch → wall face
  return { lane, full, lead };
}

// ── simulation engine (plain object, outside React) ──────────────────────

type Counts = Record<number, { allowed: number; blocked: number }>;

const zeroCounts = (): Counts =>
  Object.fromEntries(PORTS.map((p) => [p, { allowed: 0, blocked: 0 }])) as Counts;

type Match = { seq: number; index: number | "default" } | null;

type Snapshot = {
  fw: FwState;
  ids: number[];
  counts: Counts;
  error: string | null;
  match: Match;
};

type Pose = { x: number; y: number; o: number };
const HIDDEN: Pose = { x: -200, y: -200, o: 0 };

class Engine {
  private fw: FwState = INITIAL;
  private ids: number[] = [];
  private nextId = 1;
  private counts: Counts = zeroCounts();
  private error: string | null = null;
  private match: Match = null;
  private seq = 0;
  private lastHighlight = -Infinity;
  private readonly decisions = new Map<string, boolean>();
  private readonly hits = new Map<number, number[]>();
  private started: number | null = null;
  private listeners = new Set<() => void>();
  readonly history: string[] = [];
  private snap: Snapshot;

  constructor() {
    this.snap = this.build();
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = (): Snapshot => this.snap;

  private build(): Snapshot {
    return {
      fw: this.fw,
      ids: [...this.ids],
      counts: Object.fromEntries(PORTS.map((p) => [p, { ...this.counts[p] }])) as Counts,
      error: this.error,
      match: this.match,
    };
  }

  private emit() {
    this.snap = this.build();
    for (const l of this.listeners) l();
  }

  /** Run one typed command. Returns true when it was accepted. */
  run(text: string): boolean {
    const input = text.trim();
    if (!input) return false;
    this.history.push(input);
    const parsed = parse(input);
    if (!parsed.ok) {
      this.error = parsed.error;
      this.emit();
      return false;
    }
    const cmd = parsed.command;
    const res = apply(this.fw, cmd);
    if (res.error) {
      this.error = res.error;
      this.emit();
      return false;
    }
    switch (cmd.type) {
      case "rule":
        this.ids.push(this.nextId++);
        break;
      case "clear":
        this.ids = [];
        break;
      case "reset":
        this.ids = [];
        this.counts = zeroCounts();
        this.hits.clear();
        this.match = null;
        break;
      case "delete":
        this.ids.splice(cmd.k - 1, 1);
        break;
      case "up":
      case "down": {
        const a = cmd.k - 1;
        const b = cmd.type === "up" ? a - 1 : a + 1;
        [this.ids[a], this.ids[b]] = [this.ids[b], this.ids[a]];
        break;
      }
      case "default":
        break;
    }
    this.fw = res.state;
    this.error = null;
    this.emit();
    return true;
  }

  /** Judge every packet that reached the wall since the last frame. */
  tick(t: number): void {
    if (this.started === null) this.started = t;
    let changed = false;
    for (const p of SIM_SCHEDULE) {
      const k = Math.floor((t - p.at) / SIM_PERIOD);
      if (k < 0) continue;
      const dt = p.at + k * SIM_PERIOD;
      if (dt < this.started - 0.001) continue;
      const key = `${p.id}:${k}`;
      if (this.decisions.has(key)) continue;

      const verdict = decide(this.fw, p);
      const allowed = verdict.action === "allow";
      this.decisions.set(key, allowed);
      const c = this.counts[p.port];
      if (c) {
        if (allowed) c.allowed++;
        else c.blocked++;
      }
      // §10.4: highlight the last matching rule, never more than ~3 per second
      if (t - this.lastHighlight >= 0.34) {
        this.lastHighlight = t;
        this.match = { seq: ++this.seq, index: verdict.index === null ? "default" : verdict.index };
      }
      if (allowed && p.attack) {
        const { full, lane } = geometryOf(p);
        const arrive = dt + (full.length - 50 - (lane.length - STOP)) / V;
        const list = this.hits.get(p.port) ?? [];
        list.push(arrive);
        this.hits.set(p.port, list.filter((h) => h > t - 2));
      }
      changed = true;
    }
    if (this.decisions.size > 160) {
      for (const key of this.decisions.keys()) {
        const k = Number(key.split(":")[1]);
        if (k < Math.floor(t / SIM_PERIOD) - 2) this.decisions.delete(key);
      }
    }
    if (changed) this.emit();
  }

  private verdictFor(p: SimPacket, k: number): boolean {
    const known = this.decisions.get(`${p.id}:${k}`);
    return known ?? decide(this.fw, p).action === "allow";
  }

  /** Where packet p is at time t (pure read). */
  place(p: SimPacket, t: number): Pose {
    const { lane, full, lead } = geometryOf(p);
    const k = Math.floor((t - p.at + lead) / SIM_PERIOD);
    const dt = p.at + k * SIM_PERIOD;
    const local = t - (dt - lead);
    const fadeIn = Math.min(1, local / 0.3);

    if (t < dt || this.verdictFor(p, k)) {
      const d = local * V;
      if (d > full.length) return HIDDEN;
      const [x, y] = full.at(d);
      return { x, y, o: Math.max(0, Math.min(fadeIn, (full.length - d) / 70)) };
    }

    // blocked: stop at the wall face, recoil 12 px, hold, then back out fading
    const stop = lane.length - STOP;
    let d: number;
    let o = fadeIn;
    const since = t - dt;
    if (since < 0.15) d = stop - 12 * Math.sin((since / 0.15) * (Math.PI / 2));
    else if (since < 0.3) d = stop - 12;
    else {
      const q = Math.min(1, (since - 0.3) / 0.55);
      d = stop - 12 - 170 * q * q;
      o = 1 - q;
      if (q >= 1) return HIDDEN;
    }
    const [x, y] = lane.at(d);
    return { x, y, o };
  }

  /** Tick / cross shown at the wall right after packet p was judged. */
  mark(p: SimPacket, t: number): { tick: number; cross: number; draw: number } {
    const k = Math.floor((t - p.at) / SIM_PERIOD);
    const since = t - (p.at + k * SIM_PERIOD);
    if (k < 0 || since > 0.45) return { tick: 0, cross: 0, draw: 0 };
    const allowed = this.verdictFor(p, k);
    const o = 1 - Math.max(0, (since - 0.3) / 0.15);
    return { tick: allowed ? o : 0, cross: allowed ? 0 : o, draw: Math.min(1, since / 0.18) };
  }

  /** Orange flash on a door when an allowed attack walks in. */
  flash(port: number, t: number): number {
    const list = this.hits.get(port);
    if (!list) return 0;
    let v = 0;
    for (const h of list) {
      const s = t - h;
      if (s >= 0 && s < 0.5) v = Math.max(v, 0.9 * (1 - s / 0.5));
    }
    return v;
  }
}

/** Door look follows the policy for a typical (legitimate) visitor. */
function doorState(fw: FwState, port: number): "open" | "closed" | "locked" {
  const d = decide(fw, { proto: protoOf(port), port, src: "203.0.113.50" });
  if (d.action === "allow") return "open";
  return d.index === null ? "closed" : "locked";
}

// ── slide ────────────────────────────────────────────────────────────────

export function S10Simulator({ instant }: SlideProps) {
  const { preview } = useSlide();
  const [engine] = useState(() => new Engine());
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const clock = useMotionValue(preview ? 5 : 0);

  useAnimationFrame((time) => {
    if (preview) return;
    const t = time / 1000;
    engine.tick(t);
    clock.set(t);
  });

  return (
    <div className="absolute inset-0">
      <Svg>
        <Reveal instant={instant} duration={1}>
          {/* the internet */}
          <Ink d="M170 480 L300 630 L170 780 M170 480 L100 630 L170 780" w={2} color="var(--line)" />
          <InternetNode x={100} y={630} r={22} faint />
          {NODES.map((n, i) => (
            <InternetNode key={i} x={n.x} y={n.y} />
          ))}
          <Label x={96} y={410} anchor="start" size={30}>
            THE INTERNET
          </Label>
          {LANES.map((pts, i) => (
            <Ink key={i} d={roundedPath(pts, 36)} />
          ))}

          {/* conduit from the gate to each door */}
          <Ink d={`M${GATE_X} ${CABLE_Y} H${doorCx(PORTS.length - 1)}`} order={2} />
          {PORTS.map((_, i) => (
            <Ink key={i} d={`M${doorCx(i)} ${CABLE_Y} V${GROUND}`} order={3} />
          ))}

          {/* the server, seen as a building */}
          <Fill d={rectPath(610, 240, 500, GROUND - 240, 3)} fill="var(--paper)" />
          <Ink d={`M610 ${GROUND} V240 H1110 V${GROUND}`} order={1} />
          <Ink d="M596 240 H1124" w={6} order={2} />
          <Ink d={`M584 ${GROUND} H1136`} order={2} />
          <Fill d={rectPath(710, 258, 300, 62, 8)} order={3} />
          <Ink d={rectPath(710, 258, 300, 62, 8)} order={3} />
          <Label x={860} y={300} size={32}>
            192.168.1.10
          </Label>
          {PORTS.map((port, i) => (
            <g key={port}>
              <Label x={doorCx(i)} y={352} size={28} weight={400} color="var(--ink-2)">
                {SERVICES[i]}
              </Label>
              <Label x={doorCx(i)} y={388} size={30}>
                {port}
              </Label>
            </g>
          ))}
        </Reveal>

        {PORTS.map((port, i) => (
          <SimDoor
            key={port}
            i={i}
            state={doorState(snap.fw, port)}
            flash={engine.flash.bind(engine)}
            port={port}
            clock={clock}
          />
        ))}

        <Reveal instant={instant} delay={0.3}>
          <Firewall x={GATE_X} y={CABLE_Y} label="FIREWALL" />
        </Reveal>

        {SIM_SCHEDULE.map((p) => (
          <SimPacketView key={p.id} p={p} engine={engine} clock={clock} />
        ))}
      </Svg>

      <RulePanel engine={engine} snap={snap} />
    </div>
  );
}

function SimDoor({
  i,
  state,
  port,
  flash,
  clock,
}: {
  i: number;
  state: "open" | "closed" | "locked";
  port: number;
  flash: (port: number, t: number) => number;
  clock: MotionValue<number>;
}) {
  const x = doorX(i);
  const open = state === "open";
  const frame = rectPath(x, DOOR_TOP, DOOR_W, DOOR_H, 2);
  const closedLeaf = `M${x} ${DOOR_TOP} L${x + DOOR_W} ${DOOR_TOP} L${x + DOOR_W} ${GROUND} L${x} ${GROUND} Z`;
  const openLeaf = `M${x} ${DOOR_TOP} L${x + 20} ${DOOR_TOP + 10} L${x + 20} ${GROUND - 10} L${x} ${GROUND} Z`;
  const glow = useTransform(clock, (t) => flash(port, t));
  const t = { duration: dur.base, ease: ease.inOut };
  return (
    <g>
      <path d={frame} fill="var(--ink)" />
      <motion.path d={frame} fill="var(--attack)" style={{ opacity: glow }} />
      <motion.path
        initial={false}
        animate={{ d: open ? openLeaf : closedLeaf }}
        transition={t}
        fill="var(--fill)"
        stroke="var(--ink)"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <motion.circle
        cx={x + DOOR_W - 14}
        cy={DOOR_TOP + 82}
        r={4.5}
        fill="var(--ink)"
        initial={false}
        animate={{ opacity: open ? 0 : 1 }}
        transition={t}
      />
      <path d={frame} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
      <Cross x={x + DOOR_W / 2} y={DOOR_TOP + 40} show={state === "locked"} size={0.62} />
    </g>
  );
}

function SimPacketView({ p, engine, clock }: { p: SimPacket; engine: Engine; clock: MotionValue<number> }) {
  const pose = useTransform(clock, (t) => engine.place(p, t));
  const x = useTransform(pose, (v) => v.x);
  const y = useTransform(pose, (v) => v.y);
  const opacity = useTransform(pose, (v) => v.o);

  const mark = useTransform(clock, (t) => engine.mark(p, t));
  const tickO = useTransform(mark, (m) => m.tick);
  const crossO = useTransform(mark, (m) => m.cross);
  const draw = useTransform(mark, (m) => m.draw);

  return (
    <g>
      <motion.g style={{ x, y, opacity }}>
        <Packet kind={p.attack ? "attack" : "good"} tag={`${p.proto.toUpperCase()}:${p.port}`} />
      </motion.g>
      <g transform="translate(598 568) scale(0.9)">
        <motion.path
          d="M-21 1 C-16 5 -11 10 -6 16 C1 4 9 -8 22 -20"
          fill="none"
          stroke="var(--safe)"
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ opacity: tickO, pathLength: draw }}
        />
      </g>
      <g transform="translate(444 568) scale(0.9)">
        <motion.path
          d="M-17 -18 C-7 -7 3 4 18 18 M17 -17 C7 -6 -4 5 -17 17"
          fill="none"
          stroke="var(--attack)"
          strokeWidth={7}
          strokeLinecap="round"
          style={{ opacity: crossO, pathLength: draw }}
        />
      </g>
    </g>
  );
}

// ── the rule panel (HTML, right 40 %) ────────────────────────────────────

function ruleTail(rule: Rule): string {
  return rule.text.replace(/^(allow|deny)\s+/, "");
}

function RulePanel({ engine, snap }: { engine: Engine; snap: Snapshot }) {
  const [draft, setDraft] = useState("");
  const [hIndex, setHIndex] = useState<number | null>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const history = engine.history;
    if (e.key === "Enter") {
      e.preventDefault();
      if (engine.run(draft)) setDraft("");
      // On a typo the text stays, selected: typing replaces it, → lets you fix it.
      else e.currentTarget.select();
      setHIndex(null);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length === 0) return;
      const i = hIndex === null ? history.length - 1 : Math.max(0, hIndex - 1);
      setHIndex(i);
      setDraft(history[i]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (hIndex === null) return;
      const i = hIndex + 1;
      if (i >= history.length) {
        setHIndex(null);
        setDraft("");
      } else {
        setHIndex(i);
        setDraft(history[i]);
      }
    }
  };

  const totals = PORTS.reduce(
    (acc, p) => ({ allowed: acc.allowed + snap.counts[p].allowed, blocked: acc.blocked + snap.counts[p].blocked }),
    { allowed: 0, blocked: 0 },
  );

  return (
    <div
      data-no-advance
      className="absolute top-[96px] left-[1176px] flex h-[888px] w-[648px] flex-col font-mono text-ink"
    >
      <div className="text-[28px] font-semibold text-ink-2">FIREWALL RULES</div>

      <label className="mt-[18px] flex items-baseline gap-[18px] border-b-[3px] border-ink pb-[8px]">
        <span className="text-[36px] font-semibold">fw&gt;</span>
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setHIndex(null);
          }}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoComplete="off"
          aria-label="Firewall rule"
          className="min-w-0 flex-1 bg-transparent text-[36px] text-ink caret-ink outline-none"
        />
      </label>

      <div className="mt-[12px] min-h-[76px]">
        {snap.error ? (
          <div className="flex items-start gap-[12px] border-l-[6px] border-attack py-[2px] pl-[14px] text-[28px] leading-[1.25] text-ink">
            <svg width={26} height={26} viewBox="-24 -24 48 48" className="mt-[6px] shrink-0" aria-hidden>
              <path
                d="M-15 -16 C-6 -6 3 4 16 16 M15 -15 C6 -5 -4 5 -15 15"
                fill="none"
                stroke="var(--attack)"
                strokeWidth={7}
                strokeLinecap="round"
              />
            </svg>
            <span>{snap.error}</span>
          </div>
        ) : (
          <div className="text-[28px] text-ink-2">try: deny tcp port 22</div>
        )}
      </div>

      <div className="mt-[14px] flex min-h-0 flex-1 flex-col gap-[6px] overflow-hidden">
        {snap.fw.rules.length === 0 && <div className="py-[8px] text-[28px] text-ink-2">(no rules)</div>}
        {snap.fw.rules.map((rule, i) => (
          <RuleRow
            key={snap.ids[i]}
            n={i + 1}
            rule={rule}
            pulse={snap.match && snap.match.index === i ? snap.match.seq : null}
          />
        ))}
        <div className="relative mt-[6px] flex items-center gap-[16px] rounded-[10px] px-[10px] py-[6px] text-[30px]">
          <Pulse seq={snap.match && snap.match.index === "default" ? snap.match.seq : null} />
          <span className="w-[44px]" />
          <span className="text-ink-2">default</span>
          <Verdict action={snap.fw.policy === "allow" ? "ALLOW" : "DENY"} size={28} />
        </div>
      </div>

      <div className="mt-[16px] border-t-[3px] border-ink pt-[10px] text-[28px] leading-[36px]">
        <div className="grid grid-cols-[150px_1fr_1fr] items-center font-semibold text-ink-2">
          <span>PORT</span>
          <span className="flex items-center gap-[10px]">
            <MiniMark kind="tick" /> ALLOWED
          </span>
          <span className="flex items-center gap-[10px]">
            <MiniMark kind="cross" /> BLOCKED
          </span>
        </div>
        {PORTS.map((p) => (
          <div key={p} className="grid grid-cols-[150px_1fr_1fr] tabular-nums">
            <span className="font-semibold">{p}</span>
            <span>{snap.counts[p].allowed}</span>
            <span>{snap.counts[p].blocked}</span>
          </div>
        ))}
        <div className="grid grid-cols-[150px_1fr_1fr] border-t-2 border-line font-semibold tabular-nums">
          <span>all</span>
          <span>{totals.allowed}</span>
          <span>{totals.blocked}</span>
        </div>
      </div>
    </div>
  );
}

function RuleRow({ n, rule, pulse }: { n: number; rule: Rule; pulse: number | null }) {
  return (
    <motion.div
      className="relative flex items-center gap-[16px] rounded-[10px] px-[10px] py-[6px] text-[30px]"
      initial={{ clipPath: "inset(0 100% 0 0)" }}
      animate={{ clipPath: "inset(0 0% 0 0)" }}
      transition={{ duration: 0.45, ease: ease.out }}
    >
      <Pulse seq={pulse} />
      <span className="w-[44px] font-semibold">{n}</span>
      <Verdict action={rule.action === "allow" ? "ALLOW" : "DENY"} size={28} />
      <span className="min-w-0 break-words">{ruleTail(rule)}</span>
      <motion.span
        className="absolute right-[10px] bottom-0 left-[10px] h-[3px] origin-left rounded-full bg-ink"
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{ scaleX: { duration: 0.45, ease: ease.out }, opacity: { duration: 0.4, delay: 0.6 } }}
      />
    </motion.div>
  );
}

/** A brief ink outline when this line decided a packet. */
function Pulse({ seq }: { seq: number | null }) {
  if (seq === null) return null;
  return (
    <motion.span
      key={seq}
      className="pointer-events-none absolute inset-0 rounded-[10px] border-[3px] border-ink"
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.5, delay: 0.1, ease: ease.in }}
    />
  );
}

function MiniMark({ kind }: { kind: "tick" | "cross" }) {
  return (
    <svg width={24} height={24} viewBox="-24 -24 48 48" aria-hidden className="shrink-0">
      {kind === "tick" ? (
        <path
          d="M-19 1 C-14 5 -10 10 -6 15 C1 4 8 -7 19 -18"
          fill="none"
          stroke="var(--safe)"
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M-15 -16 C-6 -6 3 4 16 16 M15 -15 C6 -5 -4 5 -15 15"
          fill="none"
          stroke="var(--attack)"
          strokeWidth={7}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
