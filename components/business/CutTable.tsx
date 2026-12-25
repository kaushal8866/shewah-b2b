"use client";

/**
 * The Cut Table — its own block on /business, straight after the Cut Library.
 *
 * Ported from 05-cut-table/index.html, the approved and measured build: same
 * markup, same copy, same maths. The inline DOM script became React state; the
 * measurements (w/h, ratio, facet word, silhouette trace) come from
 * cut-table-data.json, which is data4.json copied byte for byte.
 *
 * Two cuts, one scale, one light. Side by side by default, overlay to wipe one
 * over the other, ghost outline to trace B's silhouette over A, and a measured
 * line in the middle saying what actually differs.
 *
 * Plain <img> on purpose — same reason as the Cut Library: no next/image.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import "./cut-table.css";
import RAW from "./cut-table-data.json";

type Cut = { n: string; s: string; r: number; f: string | null; wr: number; g: string };

const DATA = RAW as Cut[];

const WHATSAPP = "https://wa.me/919662266360";

/** "ANTIQUE OVAL" reads as "Antique oval" under the stone, as approved. */
const fmt = (cut: Cut) => cut.n.charAt(0) + cut.n.slice(1).toLowerCase();

/** The silhouette trace is 180 radii, base64, 0-100 of the half-width. */
function silhouette(cut: Cut) {
  const raw = atob(cut.g);
  const n = raw.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const radius = raw.charCodeAt(i) / 100;
    d +=
      (i ? "L" : "M") +
      (100 + Math.cos(angle) * radius * 100).toFixed(2) +
      " " +
      (100 + Math.sin(angle) * radius * 100).toFixed(2);
  }
  return d + "Z";
}

type Boxes = { wa: number; ha: number; wb: number; hb: number; l: number; r: number };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export default function CutTable() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  const [overlay, setOverlay] = useState(false);
  const [ghost, setGhost] = useState(false);
  const [t, setT] = useState(0.55);
  const [boxes, setBoxes] = useState<Boxes | null>(null);
  const [sheet, setSheet] = useState<"a" | "b" | null>(null);
  const [sheetQuery, setSheetQuery] = useState("");
  const [fieldQuery, setFieldQuery] = useState("");

  const stageRef = useRef<HTMLDivElement | null>(null);
  const sheetInput = useRef<HTMLInputElement | null>(null);
  const dragging = useRef(false);

  const A = DATA[a];
  const B = DATA[b];

  /* Both stones share one scale: each is fitted into the same height and the
     same available width, so the widths differ only by the real proportions. */
  const measure = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return;
    const avail = overlay ? rect.width * 0.9 : rect.width * 0.5 - 24;
    const height = rect.height * 0.82;
    const fit = (cut: Cut) => {
      let h = height;
      let w = h * cut.wr;
      if (w > avail) {
        w = avail;
        h = w / cut.wr;
      }
      return [w, h] as const;
    };
    const [wa, ha] = fit(DATA[a]);
    const [wb, hb] = fit(DATA[b]);
    setBoxes({
      wa,
      ha,
      wb,
      hb,
      l: (rect.width - Math.max(wa, wb)) / 2 - 8,
      r: (rect.width + Math.max(wa, wb)) / 2 + 8,
    });
  }, [a, b, overlay]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure]);

  /* A pair can be linked straight into the page, which is also how the previews
     were recorded: ?a=ashoka&b=pear-step-1&over=1&ghost=1&t=0.4 */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ia = DATA.findIndex((cut) => cut.s === params.get("a"));
    const ib = DATA.findIndex((cut) => cut.s === params.get("b"));
    if (ia >= 0) setA(ia);
    if (ib >= 0) setB(ib);
    if (params.get("over") === "1") setOverlay(true);
    if (params.get("ghost") === "1") setGhost(true);
    const raw = params.get("t");
    if (raw) {
      const parsed = Number.parseFloat(raw);
      if (!Number.isNaN(parsed)) setT(clamp01(parsed));
    }
  }, []);

  /* Drag anywhere on the stage, or on the wipe handle itself. */
  const setFromEvent = useCallback(
    (event: PointerEvent) => {
      const stage = stageRef.current;
      const range = boxes;
      if (!stage || !range) return;
      const rect = stage.getBoundingClientRect();
      setT(clamp01((event.clientX - rect.left - range.l) / Math.max(1, range.r - range.l)));
    },
    [boxes]
  );

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (dragging.current) setFromEvent(event);
    };
    const up = () => {
      dragging.current = false;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [setFromEvent]);

  const onStageDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    setFromEvent(event.nativeEvent);
    event.preventDefault();
  };

  /* Sheet: the searchable name list behind each slot. */
  const openSheet = (which: "a" | "b") => {
    setSheet(which);
    setSheetQuery("");
  };

  useEffect(() => {
    if (!sheet) return;
    const timer = window.setTimeout(() => sheetInput.current?.focus(), 80);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheet(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [sheet]);

  const sheetTerm = sheetQuery.trim().toUpperCase();
  const sheetCuts = useMemo(
    () => (sheetTerm ? DATA.filter((cut) => cut.n.indexOf(sheetTerm) > -1) : DATA),
    [sheetTerm]
  );

  /* The drifting rows below: 24 stones, repeated once so the loop is seamless. */
  const fieldTerm = fieldQuery.trim().toUpperCase();
  const fieldCuts = useMemo(() => {
    const picks: number[] = [];
    for (let i = 0; i < 24; i++) picks.push((i * 7) % DATA.length);
    return picks
      .map((index) => ({ index, cut: DATA[index] }))
      .filter(
        ({ cut }) =>
          !fieldTerm || cut.s.toUpperCase().replace(/-/g, " ").indexOf(fieldTerm) > -1
      );
  }, [fieldTerm]);

  const difference = Math.abs(A.r - B.r);
  const fact =
    difference < 0.06
      ? "same proportions"
      : (B.r > A.r ? "B " : "A ") +
        Math.round((Math.max(A.r, B.r) / Math.min(A.r, B.r) - 1) * 100) +
        "% longer";

  const x = boxes ? boxes.l + t * (boxes.r - boxes.l) : 0;
  const ask =
    WHATSAPP +
    "?text=" +
    encodeURIComponent(
      "Hi Shewah, I run a jewellery store and would like to ask about the " +
        A.n +
        " and the " +
        B.n +
        " cuts."
    );

  const loadIntoA = (index: number) => {
    setA(index);
    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <section
      id="cut-table"
      aria-labelledby="ct-headline"
      style={{ "--x": `${x}px` } as CSSProperties}
    >
      <div className="wrap">
        <header>
          <div className="eyebrow">
            <i />
            The cut table
            <i />
          </div>
          <h2 className="serif ct-title" id="ct-headline">
            Put two cuts side by side.
          </h2>
          <p className="sub">
            Every cut in the library, drawn at the same scale in the same light. Set one against
            another, overlay them to see the proportion, and read what actually differs.
          </p>
        </header>

        <div
          className={`stage ${overlay ? "overlay" : "split"}`}
          ref={stageRef}
          onPointerDown={onStageDown}
        >
          <div className="slot a">
            <div
              className="box"
              style={{ width: boxes?.wa, height: boxes?.ha }}
            >
              <img src={`/shapes/${A.s}.webp`} alt={A.n} width={360} height={360} />
              <svg
                className="ghost"
                viewBox="0 0 200 200"
                preserveAspectRatio="none"
                style={{ display: ghost && !overlay ? "block" : "none" }}
                aria-hidden="true"
              >
                <path d={silhouette(B)} />
              </svg>
            </div>
          </div>

          <div className="slot b">
            <div
              className="box"
              style={{ width: boxes?.wb, height: boxes?.hb }}
            >
              <img src={`/shapes/${B.s}.webp`} alt={B.n} width={360} height={360} />
            </div>
          </div>

          <div className="olab a">{`A · ${A.n}`}</div>
          <div className="olab b">{`B · ${B.n}`}</div>
          <div className="wipe">
            <span className="grip" />
          </div>
          <div className={overlay ? "hint on" : "hint"}>Drag to slide one over the other</div>
        </div>

        <div className="names">
          <div className="n">
            <b>{fmt(A)}</b>
            <span>{A.r.toFixed(2)} : 1{A.f ? `  ·  ${A.f}` : ""}</span>
          </div>
          <div className="mid">{fact}</div>
          <div className="n right">
            <b>{fmt(B)}</b>
            <span>{B.r.toFixed(2)} : 1{B.f ? `  ·  ${B.f}` : ""}</span>
          </div>
        </div>

        <div className="controls">
          <button type="button" className="pick" onClick={() => openSheet("a")}>
            A<em>{fmt(A)}</em>
          </button>
          <button type="button" className="pick" onClick={() => openSheet("b")}>
            B<em>{fmt(B)}</em>
          </button>
          <button
            type="button"
            className={overlay ? "pill on" : "pill"}
            onClick={() => setOverlay((value) => !value)}
          >
            {overlay ? "Side by side" : "Overlay"}
          </button>
          <button
            type="button"
            className={ghost ? "pill on" : "pill"}
            onClick={() => setGhost((value) => !value)}
          >
            Ghost outline
          </button>
          <a className="ask" href={ask} target="_blank" rel="noopener noreferrer">
            Ask about these two
          </a>
        </div>

        <section className="field">
          <div className="fhead">
            <div>
              <h2 className="serif">Or find a cut by name.</h2>
              <p>Tap any stone to load it into the table.</p>
            </div>
            <div className="search">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden="true">
                <circle cx="7" cy="7" r="4.6" />
                <path d="M10.6 10.6L14 14" />
              </svg>
              <input
                value={fieldQuery}
                onChange={(event) => setFieldQuery(event.target.value)}
                placeholder={`Search ${DATA.length} cuts`}
                autoComplete="off"
                aria-label="Search the cuts"
              />
            </div>
          </div>
          <div className="rows">
            {["", "rev"].map((direction) => (
              <div key={direction || "fwd"} className={`row ${direction}`.trim()}>
                {[0, 1].map((copy) =>
                  fieldCuts.map(({ index, cut }) => (
                    <div
                      className="item"
                      key={`${direction}-${copy}-${cut.s}`}
                      onClick={() => loadIntoA(index)}
                    >
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                        <ellipse cx="50" cy="50" rx="45" ry="45" />
                      </svg>
                      <img
                        src={`/shapes/180/${cut.s}.webp`}
                        alt={cut.n}
                        width={180}
                        height={180}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className={sheet ? "sheet on" : "sheet"}>
        <div className="shead">
          <h3>{sheet === "b" ? "Choose cut B" : "Choose cut A"}</h3>
          <button type="button" className="close" onClick={() => setSheet(null)}>
            Close
          </button>
        </div>
        <div className="search" style={{ maxWidth: 1080, margin: "0 auto 14px" }}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden="true">
            <circle cx="7" cy="7" r="4.6" />
            <path d="M10.6 10.6L14 14" />
          </svg>
          <input
            ref={sheetInput}
            value={sheetQuery}
            onChange={(event) => setSheetQuery(event.target.value)}
            placeholder="Type a name, e.g. pear or cushion"
            autoComplete="off"
            aria-label="Type a cut name"
          />
        </div>
        <ul className="list">
          {sheetCuts.map((cut) => (
            <li key={cut.s}>
              <button
                type="button"
                onClick={() => {
                  if (sheet === "b") setB(DATA.indexOf(cut));
                  else setA(DATA.indexOf(cut));
                  setSheet(null);
                }}
              >
                {cut.n}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
