import { route, type Pt, type Route } from "./geometry";

/**
 * §5.6 The shared network map, in 1920×1080 stage coordinates.
 * Internet on the left (x 120–560), the border at x = 960, our network on the
 * right (x 1300–1800). Three lanes at y = 560 / 660 / 760 converge on the one
 * border point, which is where the firewall's gate stands.
 */

export const LANE_Y = [560, 660, 760] as const;
export const GATE: Pt = [960, 660];

export const NODES = [
  { x: 250, y: 560, r: 38 },
  { x: 440, y: 660, r: 38 },
  { x: 270, y: 760, r: 38 },
] as const;

// Kept above y ≈ 800 so the bottom-left stays clear for captions and credits.
export const FAINT_NODES = [
  { x: 140, y: 660, r: 24 },
  { x: 530, y: 500, r: 22 },
  { x: 390, y: 480, r: 18 },
] as const;

/** faint links that make the left side read as "a mesh of strangers" */
export const MESH: readonly (readonly [Pt, Pt])[] = [
  [[250, 560], [440, 660]],
  [[440, 660], [270, 760]],
  [[250, 560], [140, 660]],
  [[140, 660], [270, 760]],
  [[440, 660], [530, 500]],
  [[250, 560], [390, 480]],
  [[390, 480], [530, 500]],
];

export const ROUTER: Pt = [1340, 660];
export const RACK: Pt = [1640, 470];
export const LAPTOP_A: Pt = [1680, 704]; // hinge centre
export const LAPTOP_B: Pt = [1600, 884];

export type Lane = 0 | 1 | 2;
export type Dest = "rack" | "laptopA" | "laptopB";

export const LANES: Record<Lane, Pt[]> = {
  0: [[NODES[0].x + 38, 560], [780, 560], [900, 660], GATE],
  1: [[NODES[1].x + 38, 660], GATE],
  2: [[NODES[2].x + 38, 760], [780, 760], [900, 660], GATE],
};

export const UPLINK: Pt[] = [GATE, [1278, 660]];

export const BRANCHES: Record<Dest, Pt[]> = {
  rack: [ROUTER, [1340, 470], [1588, 470]],
  laptopA: [ROUTER, [1618, 660]],
  laptopB: [ROUTER, [1340, 840], [1538, 840]],
};

/** Full path a packet takes: node → lane → gate → router → device. */
export function mapRoute(lane: Lane, dest: Dest): Route {
  return route([...LANES[lane], ...UPLINK.slice(1), ...BRANCHES[dest]]);
}

/** Distance along mapRoute(lane, …) at which a packet reaches the gate. */
export function gateDistance(lane: Lane): number {
  return route(LANES[lane]).length;
}

/** The internet half only: node → gate (for packets that stop at the wall). */
export function laneRoute(lane: Lane): Route {
  return route(LANES[lane]);
}
