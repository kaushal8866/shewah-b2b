"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { traceStone, type Trace } from "./lightTrace";

/* Stone B arrives on the contrast: it starts where the fixed stone sits and the
   sweep lands on 41.8, so the module opens on the difference between the two
   stones rather than on two identical ones. */
const TABLE_PCT = 57;
const CROWN_DEG = 34.5;
const A_PAVILION = 40.9;
const B_START = 40.9;
const B_SETTLE = 41.8;
const CONE = 25;
const RAYS = 7;

const WINDOW_MIN = 40.6;
const WINDOW_MAX = 41.8;

const DRAW_MS = 900;
const STAGGER_MS = 45;
const SWEEP_MS = 2200;

function path(points: Array<[number, number]>) {
 return points.map((p, i) => \`${i === 0 ? "M" : "L"}${p[0].toFixed(4)},${p[1].toFixed(4)}\`).join(" ");
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

type Phase = "idle" | "draw" | "sweep" | "done";

function Stone({ trace, tag, phase }: { trace: Trace; tag: string; phase: Phase }) {
 const t = trace.tableHalf;
 const ch = trace.crownHeight;
 const coneRun = 0.62;
 const coneSpread = coneRun * Math.tan((CONE * Math.PI) / 180);
 const drawn = phase === "draw";
 const ready = phase === "sweep" || phase === "done";

 return (
 
 
 
 

 <path d={\`${path(trace.outline)} Z\`} className="lt-body" />
 

 {trace.rays.map((ray, i) => (
 
 ))}

 
 
 );
}

export default function LightTest() {
 const root = useRef (null);
 const [phase, setPhase] = useState ("idle");
 const [pavilion, setPavilion] = useState(B_START);

 /* Come alive when the module arrives, the way the Cut Library does. The sweep
 runs once and then hands the angle to the slider; it never loops, and it
 settles on the same value the slider would show if you dragged there. */
 useEffect(() => {
 const node = root.current;
 if (!node) return;

 if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
 setPhase("done");
 return;
 }

 let timers: number[] = [];
 let raf = 0;

 const run = () => {
 setPhase("draw");
 const drawTime = DRAW_MS + STAGGER_MS * RAYS;
 timers.push(
 window.setTimeout(() => {
 setPhase("sweep");
 const start = performance.now();
 const step = (now: number) => {
 const t = Math.min(1, (now - start) / SWEEP_MS);
 setPavilion(Number((B_START + (B_SETTLE - B_START) * easeInOut(t)).toFixed(1)));
 if (t < 1) raf = requestAnimationFrame(step);
 else setPhase("done");
 };
 raf = requestAnimationFrame(step);
 }, drawTime)
 );
 };

 if (!("IntersectionObserver" in window)) {
 run();
 return () => timers.forEach(clearTimeout);
 }

 const io = new IntersectionObserver(
 (entries) => {
 entries.forEach((entry) => {
 if (!entry.isIntersecting) return;
 io.disconnect();
 run();
 });
 },
 { threshold: 0.35 }
 );
 io.observe(node);

 return () => {
 io.disconnect();
 timers.forEach(clearTimeout);
 if (raf) cancelAnimationFrame(raf);
 };
 }, []);

 const a = useMemo(() => traceStone({ tablePct: TABLE_PCT, crownDeg: CROWN_DEG, pavilionDeg: A_PAVILION }, CONE, RAYS), []);
 const b = useMemo(() => traceStone({ tablePct: TABLE_PCT, crownDeg: CROWN_DEG, pavilionDeg: pavilion }, CONE, RAYS), [pavilion]);

 return (
 
 
 
 
 
 A 
 Fixed 
 EX · EX · EX 
 pavilion {A_PAVILION.toFixed(1)}° 
 
 returned light leaves the crown {a.crownAngle === null ? "—" : \`${a.crownAngle.toFixed(0)}°\`} off vertical
 
 
 

 
 
 
 B 
 You are moving this one 
 EX · EX · EX 
 pavilion {pavilion.toFixed(1)}° 
 
 returned light leaves the crown {b.crownAngle === null ? "—" : \`${b.crownAngle.toFixed(0)}°\`} off vertical
 
 
 
 

 
 
 Pavilion angle of stone B
 {pavilion.toFixed(1)}° 
 
  {
 setPavilion(Number(event.target.value));
 setPhase("done");
 }}
 aria-describedby="lt-window"
 />
 
 {WINDOW_MIN.toFixed(1)}° 
 {WINDOW_MAX.toFixed(1)}° 
 
 
 Both ends of this slider sit inside an Excellent round brilliant grade: 40.6° to 41.8° is
 the pavilion range published for it. Move the slider and stone B’s grade never changes. Only
 where the light goes does.
 
 
 
 );
}

