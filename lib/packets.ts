import type { FlowItem } from "@/components/visuals/Flow";
import { gateDistance, mapRoute, type Dest, type Lane } from "./map";

/**
 * Fixed packet schedules. No randomness anywhere: the same second of the
 * same slide always looks the same.
 */

/** Calm traffic for the title / closing / thanks maps: a 12 s loop. */
export const CALM_SPEED = 210; // px/s, slower than packetSpeed on purpose
export const CALM_PERIOD = 12;

const calmPlan: { lane: Lane; dest: Dest; gateAt: number; tag?: string }[] = [
  { lane: 1, dest: "laptopA", gateAt: 0, tag: "TCP:443" },
  { lane: 0, dest: "rack", gateAt: 2 },
  { lane: 2, dest: "laptopB", gateAt: 4, tag: "UDP:53" },
  { lane: 1, dest: "rack", gateAt: 6 },
  { lane: 0, dest: "laptopA", gateAt: 8, tag: "TCP:443" },
  { lane: 2, dest: "rack", gateAt: 10 },
];

/** Packets are timed by when they reach the border, so on the shared
 *  uplink they are always ≥ 2 s × speed apart (well over the 90 px rule). */
export const calmFlow: FlowItem[] = calmPlan.map(({ lane, dest, gateAt, tag }) => ({
  route: mapRoute(lane, dest),
  start: gateAt - gateDistance(lane) / CALM_SPEED,
  speed: CALM_SPEED,
  tag,
}));

// ── Live rule simulator (§10.3) ───────────────────────────────────────────

export type SimPacket = {
  id: number;
  /** seconds into the 12 s loop when the packet leaves the internet */
  at: number;
  proto: "tcp" | "udp";
  port: number;
  src: string;
  attack: boolean;
  /** which of the three incoming lanes it travels on */
  lane: 0 | 1 | 2;
};

export const SIM_PERIOD = 12;

/**
 * 24 packets per 12 s loop: mostly HTTPS visitors, some plain web and DNS,
 * plus an SSH brute force and an RDP scan from 198.51.100.66.
 */
export const SIM_SCHEDULE: SimPacket[] = (
  [
    [0.0, "tcp", 443, "203.0.113.10", false],
    [0.5, "tcp", 22, "198.51.100.66", true],
    [1.0, "tcp", 443, "203.0.113.14", false],
    [1.5, "udp", 53, "192.0.2.53", false],
    [2.0, "tcp", 80, "203.0.113.21", false],
    [2.5, "tcp", 443, "203.0.113.18", false],
    [3.0, "tcp", 22, "198.51.100.66", true],
    [3.5, "tcp", 443, "203.0.113.27", false],
    [4.0, "tcp", 3389, "198.51.100.66", true],
    [4.5, "tcp", 443, "203.0.113.33", false],
    [5.0, "tcp", 80, "203.0.113.25", false],
    [5.5, "tcp", 22, "198.51.100.66", true],
    [6.0, "tcp", 443, "203.0.113.40", false],
    [6.5, "udp", 53, "192.0.2.53", false],
    [7.0, "tcp", 443, "203.0.113.12", false],
    [7.5, "tcp", 3389, "198.51.100.66", true],
    [8.0, "tcp", 443, "203.0.113.36", false],
    [8.5, "tcp", 22, "198.51.100.66", true],
    [9.0, "tcp", 80, "203.0.113.31", false],
    [9.5, "tcp", 443, "203.0.113.22", false],
    [10.0, "tcp", 22, "198.51.100.66", true],
    [10.5, "tcp", 443, "203.0.113.17", false],
    [11.0, "tcp", 3389, "198.51.100.66", true],
    [11.5, "tcp", 443, "203.0.113.29", false],
  ] as const
).map(([at, proto, port, src, attack], id) => ({
  id,
  at,
  proto,
  port,
  src,
  attack,
  lane: ((id * 2) % 3) as 0 | 1 | 2,
}));
