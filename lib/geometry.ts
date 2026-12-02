/**
 * Cable geometry. Packets travel ALONG cables (§9), so every cable is a
 * polyline whose cumulative lengths are computed once; `at(d)` is the
 * equivalent of SVGPathElement.getPointAtLength, but works on the server too.
 */

export type Pt = readonly [number, number];

export type Route = {
  pts: readonly Pt[];
  length: number;
  /** cumulative length at each point */
  cum: readonly number[];
  /** point at distance d along the route (clamped) */
  at: (d: number) => Pt;
  /** point at fraction t ∈ [0, 1] */
  atT: (t: number) => Pt;
  /** distance along the route of the point closest to x (for straight runs) */
  distAtX: (x: number) => number;
};

export function route(pts: readonly Pt[]): Route {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    cum.push(cum[i - 1] + Math.hypot(x1 - x0, y1 - y0));
  }
  const length = cum[cum.length - 1];

  const at = (d: number): Pt => {
    const dist = Math.min(Math.max(d, 0), length);
    let i = 1;
    while (i < cum.length - 1 && cum[i] < dist) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const k = (dist - cum[i - 1]) / seg;
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
  };

  const distAtX = (x: number): number => {
    for (let i = 1; i < pts.length; i++) {
      const [x0] = pts[i - 1];
      const [x1] = pts[i];
      if ((x >= x0 && x <= x1) || (x <= x0 && x >= x1)) {
        const k = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
        return cum[i - 1] + (cum[i] - cum[i - 1]) * k;
      }
    }
    return x < pts[0][0] ? 0 : length;
  };

  return { pts, length, cum, at, atT: (t) => at(t * length), distAtX };
}

/** SVG path for a polyline with rounded corners (radius r). */
export function roundedPath(pts: readonly Pt[], r = 24): string {
  if (pts.length < 3) return `M${pts.map((p) => p.join(" ")).join(" L")}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    const l1 = Math.hypot(cx - px, cy - py);
    const l2 = Math.hypot(nx - cx, ny - cy);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const ax = cx - ((cx - px) / l1) * rr;
    const ay = cy - ((cy - py) / l1) * rr;
    const bx = cx + ((nx - cx) / l2) * rr;
    const by = cy + ((ny - cy) / l2) * rr;
    d += ` L${round(ax)} ${round(ay)} Q${cx} ${cy} ${round(bx)} ${round(by)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last[0]} ${last[1]}`;
}

/** Rounded rectangle as a single path (so it can be drawn with pathLength). */
export function rectPath(x: number, y: number, w: number, h: number, r = 8): string {
  const rr = Math.min(r, w / 2, h / 2);
  return [
    `M${x + rr} ${y}`,
    `H${x + w - rr}`,
    `Q${x + w} ${y} ${x + w} ${y + rr}`,
    `V${y + h - rr}`,
    `Q${x + w} ${y + h} ${x + w - rr} ${y + h}`,
    `H${x + rr}`,
    `Q${x} ${y + h} ${x} ${y + h - rr}`,
    `V${y + rr}`,
    `Q${x} ${y} ${x + rr} ${y}`,
    "Z",
  ].join(" ");
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Deterministic pseudo-random in [0, 1) from an integer seed (no Math.random). */
export function hash01(seed: number): number {
  let x = (seed | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
