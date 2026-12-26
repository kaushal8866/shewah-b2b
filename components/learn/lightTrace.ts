/**
 * A two-dimensional ray trace through the cross-section of a round brilliant.
 *
 * This is real geometry, not an illustration. Each ray is traced with Snell's
 * law at every facet it meets, and a ray that strikes an internal facet at more
 * than the critical angle is reflected instead of refracted, which is total
 * internal reflection. Nothing here is hand-placed or animated to look right:
 * the paths fall out of the arithmetic.
 *
 * What it models: one flat slice through the middle of a round brilliant, with
 * a table, two crown facets and two pavilion facets meeting at a culet, lit by
 * parallel rays arriving perpendicular to the table. Refractive index 2.417,
 * which puts the critical angle at 24.44 degrees.
 *
 * What it does not model: the third dimension. A real round brilliant has 57 or
 * 58 facets and is lit from every direction at once, and a laboratory traces
 * thousands of rays across that whole volume. A single slice cannot tell you how
 * bright a stone is. It can tell you where one ray goes.
 */

export const N_DIAMOND = 2.417;
export const CRITICAL_DEG = (Math.asin(1 / N_DIAMOND) * 180) / Math.PI;

export type Outcome = "eye" | "crown" | "leak" | "lost";

export type Ray = {
  /** Points in stone coordinates. x across the girdle, y downward, girdle at 0. */
  points: Array<[number, number]>;
  outcome: Outcome;
  /** Degrees from straight up at which the ray leaves the stone, if it leaves. */
  exitAngle: number | null;
};

export type Proportions = {
  tablePct: number;
  crownDeg: number;
  pavilionDeg: number;
};

export type Trace = {
  rays: Ray[];
  /** Outline of the cross-section, for drawing. */
  outline: Array<[number, number]>;
  /** Rays that leave through the table or crown inside the viewer cone. */
  toEye: number;
  /** Rays that leave the stone at all, in any direction. */
  leave: number;
  /** Rays that leave through the pavilion. */
  leak: number;
  /** Typical angle from vertical at which returned rays leave the crown. */
  crownAngle: number | null;
  total: number;
  /** Half-width of the table, in stone coordinates. */
  tableHalf: number;
  crownHeight: number;
  pavilionDepth: number;
};

type Pt = [number, number];
type Seg = { name: string; a: Pt; b: Pt };

const GIRDLE = 1;

function geometry({ tablePct, crownDeg, pavilionDeg }: Proportions) {
  const t = (tablePct / 100) * GIRDLE;
  const ch = (GIRDLE - t) * Math.tan((crownDeg * Math.PI) / 180);
  const pd = GIRDLE * Math.tan((pavilionDeg * Math.PI) / 180);
  return { t, ch, pd };
}

function intersect(p: Pt, d: Pt, a: Pt, b: Pt): { s: number; u: number } | null {
  const ex = b[0] - a[0];
  const ey = b[1] - a[1];
  const den = ex * d[1] - ey * d[0];
  if (Math.abs(den) < 1e-12) return null;
  const s = (ex * (a[1] - p[1]) - ey * (a[0] - p[0])) / den;
  const u = (d[0] * (a[1] - p[1]) - d[1] * (a[0] - p[0])) / den;
  if (s > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) return { s, u };
  return null;
}

/** Snell's law. Returns null when the ray cannot leave and must reflect. */
function refract(d: Pt, n: Pt, eta: number): Pt | null {
  const cosi = -(d[0] * n[0] + d[1] * n[1]);
  const k = 1 - eta * eta * (1 - cosi * cosi);
  if (k < 0) return null;
  const cost = Math.sqrt(k);
  return [eta * d[0] + (eta * cosi - cost) * n[0], eta * d[1] + (eta * cosi - cost) * n[1]];
}

function traceRay(x0: number, props: Proportions, coneDeg: number): Ray {
  const { t, ch, pd } = geometry(props);
  const segments: Seg[] = [
    { name: "table", a: [-t, -ch], b: [t, -ch] },
    { name: "crownR", a: [t, -ch], b: [GIRDLE, 0] },
    { name: "crownL", a: [-GIRDLE, 0], b: [-t, -ch] },
    { name: "pavR", a: [GIRDLE, 0], b: [0, pd] },
    { name: "pavL", a: [0, pd], b: [-GIRDLE, 0] },
  ];

  let p: Pt = [x0, -ch - 0.3];
  let d: Pt = [0, 1];
  const points: Pt[] = [p];
  let inside = false;

  for (let bounce = 0; bounce < 12; bounce += 1) {
    let hit: { s: number; name: string; a: Pt; b: Pt } | null = null;
    for (const seg of segments) {
      const r = intersect(p, d, seg.a, seg.b);
      if (r && (hit === null || r.s < hit.s - 1e-12)) {
        hit = { s: r.s, name: seg.name, a: seg.a, b: seg.b };
      }
    }
    if (!hit) return { points, outcome: "lost", exitAngle: null };

    p = [p[0] + d[0] * hit.s, p[1] + d[1] * hit.s];
    points.push(p);

    const ex = hit.b[0] - hit.a[0];
    const ey = hit.b[1] - hit.a[1];
    const len = Math.hypot(ex, ey);
    let n: Pt = [ey / len, -ex / len];
    if (n[0] * d[0] + n[1] * d[1] > 0) n = [-n[0], -n[1]];

    if (!inside) {
      const entered = refract(d, n, 1 / N_DIAMOND);
      if (!entered) return { points, outcome: "lost", exitAngle: null };
      d = entered;
      inside = true;
      continue;
    }

    const out = refract(d, n, N_DIAMOND);
    if (!out) {
      const dot = d[0] * n[0] + d[1] * n[1];
      d = [d[0] - 2 * dot * n[0], d[1] - 2 * dot * n[1]];
      continue;
    }

    const exitAngle = (Math.atan2(out[0], -out[1]) * 180) / Math.PI;
    const throughCrown = hit.name === "table" || hit.name === "crownL" || hit.name === "crownR";
    const outcome: Outcome = throughCrown
      ? Math.abs(exitAngle) <= coneDeg
        ? "eye"
        : "crown"
      : "leak";
    return { points, outcome, exitAngle };
  }

  return { points, outcome: "lost", exitAngle: null };
}

/**
 * Trace a fan of parallel rays arriving perpendicular to the table.
 * `coneDeg` is how far off vertical a ray may leave and still count as
 * reaching a viewer looking straight down at the stone.
 */
export function traceStone(props: Proportions, coneDeg = 25, rayCount = 11): Trace {
  const { t, ch, pd } = geometry(props);
  const rays: Ray[] = [];
  for (let i = 0; i < rayCount; i += 1) {
    const x = -0.8 * t + (1.6 * t * i) / (rayCount - 1);
    rays.push(traceRay(x, props, coneDeg));
  }
  const crownAngles = rays
    .filter((r) => (r.outcome === "eye" || r.outcome === "crown") && r.exitAngle !== null)
    .map((r) => Math.abs(r.exitAngle as number))
    .sort((a, b) => a - b);
  const crownAngle = crownAngles.length
    ? crownAngles[Math.floor(crownAngles.length / 2)]
    : null;
  return {
    rays,
    outline: [
      [-t, -ch],
      [t, -ch],
      [GIRDLE, 0],
      [0, pd],
      [-GIRDLE, 0],
    ],
    toEye: rays.filter((r) => r.outcome === "eye").length,
    leave: rays.filter((r) => r.outcome !== "lost").length,
    leak: rays.filter((r) => r.outcome === "leak").length,
    crownAngle,
    total: rayCount,
    tableHalf: t,
    crownHeight: ch,
    pavilionDepth: pd,
  };
}
