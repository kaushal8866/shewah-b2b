"use client";

import { useMemo, useState } from "react";
import { traceStone, type Trace } from "./lightTrace";

const TABLE_PCT = 57;
const CROWN_DEG = 34.5;
const A_PAVILION = 40.9;
const CONE = 25;
const RAYS = 7;

const WINDOW_MIN = 40.6;
const WINDOW_MAX = 41.8;

function path(points: Array<[number, number]>) {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(4)},${p[1].toFixed(4)}`).join(" ");
}

function Stone({ trace, tag }: { trace: Trace; tag: string }) {
  const t = trace.tableHalf;
  const ch = trace.crownHeight;
  const coneRun = 0.62;
  const coneSpread = coneRun * Math.tan((CONE * Math.PI) / 180);

  return (
    <svg viewBox="-1.5 -1.3 3.0 2.6" className="lt-stone" role="img" aria-label={`${tag}: ray paths through the cross-section`}>
      {/* the cone a viewer looking straight down can actually see */}
      <polygon
        points={`${-t},${-ch} ${-t - coneSpread},${-ch - coneRun} ${t + coneSpread},${-ch - coneRun} ${t},${-ch}`}
        className="lt-cone"
      />
      <line x1={-t} y1={-ch} x2={-t - coneSpread} y2={-ch - coneRun} className="lt-cone-edge" />
      <line x1={t} y1={-ch} x2={t + coneSpread} y2={-ch - coneRun} className="lt-cone-edge" />

      {/* the stone */}
      <path d={`${path(trace.outline)} Z`} className="lt-body" />
      <line x1={-1} y1={0} x2={1} y2={0} className="lt-girdle" />

      {/* the rays */}
      {trace.rays.map((ray, i) => (
        <path key={i} d={path(ray.points)} className={`lt-ray lt-${ray.outcome}`} />
      ))}

      {/* the eye */}
      <circle cx={0} cy={-ch - coneRun - 0.06} r={0.045} className="lt-eyemark" />
    </svg>
  );
}

export default function LightTest() {
  const [pavilion, setPavilion] = useState(WINDOW_MAX);

  const a = useMemo(() => traceStone({ tablePct: TABLE_PCT, crownDeg: CROWN_DEG, pavilionDeg: A_PAVILION }, CONE, RAYS), []);
  const b = useMemo(() => traceStone({ tablePct: TABLE_PCT, crownDeg: CROWN_DEG, pavilionDeg: pavilion }, CONE, RAYS), [pavilion]);

  const insideWindow = pavilion >= WINDOW_MIN && pavilion <= WINDOW_MAX;

  return (
    <div className="lt">
      <div className="lt-pair">
        <figure className="lt-panel">
          <Stone trace={a} tag="Stone A" />
          <figcaption>
            <span className="lt-tag">A</span>
            <span className="lt-name">Fixed</span>
            <span className="lt-grade">EX · EX · EX</span>
            <span className="lt-num">pavilion {A_PAVILION.toFixed(1)}°</span>
            <span className="lt-read">
              {a.toEye} of {a.total} rays leave within {CONE}° of vertical
            </span>
          </figcaption>
        </figure>

        <figure className="lt-panel">
          <Stone trace={b} tag="Stone B" />
          <figcaption>
            <span className="lt-tag">B</span>
            <span className="lt-name">You are moving this one</span>
            <span className="lt-grade">EX · EX · EX</span>
            <span className="lt-num">pavilion {pavilion.toFixed(1)}°</span>
            <span className="lt-read">
              {b.toEye} of {b.total} rays leave within {CONE}° of vertical
              {b.leak > 0 ? `, ${b.leak} leave through the pavilion` : ""}
            </span>
          </figcaption>
        </figure>
      </div>

      <div className="lt-control">
        <label htmlFor="lt-pavilion">
          Pavilion angle of stone B
          <span className="lt-value">{pavilion.toFixed(1)}°</span>
        </label>
        <input
          id="lt-pavilion"
          type="range"
          min={36}
          max={45}
          step={0.1}
          value={pavilion}
          onChange={(event) => setPavilion(Number(event.target.value))}
          aria-describedby="lt-window"
        />
        <div className="lt-scale" aria-hidden="true">
          <span>36°</span>
          <span className="lt-window-mark" style={{ left: `${((WINDOW_MIN - 36) / 9) * 100}%`, width: `${((WINDOW_MAX - WINDOW_MIN) / 9) * 100}%` }} />
          <span>45°</span>
        </div>
        <p id="lt-window" className="lt-note">
          The shaded band on the track is the 40.6° to 41.8° pavilion angle that sits inside an Excellent
          round brilliant grade. {insideWindow ? "B is inside that band right now." : "B is outside that band right now, which is no longer an Excellent stone."}
        </p>
      </div>
    </div>
  );
}
