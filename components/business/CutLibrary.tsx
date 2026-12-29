"use client";

/**
 * The Cut Library — section for /business.
 *
 * Ported from 03-light-section/a.html, the approved light build. Same markup,
 * same copy, same motion. The only structural changes are the ones a React
 * component needs: the 143 names live in a module-level const, the search term
 * is state instead of DOM mutation, and the reveal animation is a class on the
 * article instead of an IntersectionObserver writing to classList.
 *
 * Plain <img> on purpose. next/image would push 143 files through the Vercel
 * image optimiser and this project has already been paused once for CPU. The
 * files are pre-sized (360 and 180), so nothing needs optimising per request.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import "./cut-library.css";

type Cut = { name: string; slug: string };

/** The page's own WhatsApp link. Do not swap it for another number. */
const WHATSAPP =
  "https://wa.me/919662266360?text=Hi%20Shewah%2C%20I%20run%20a%20jewellery%20store%20and%20would%20like%20to%20learn%20more%20about%20partnering.";

/**
 * All 143 cuts. The fifteen names the owner corrected in December 2026 are
 * corrected here too, so this section says what the cut pages say. LONGS,
 * BEIGNER SHILD and TAPPER stay exactly as he wrote them. The slug is the
 * image filename and is not renamed with the name.
 */
const CUTS: Cut[] = [
  { name: "ANTIQUE OVAL", slug: "antique-oval" },
  { name: "ARROW HEAD", slug: "arrow-head" },
  { name: "ASHOKA", slug: "ashoka" },
  { name: "ASSCHER", slug: "asscher" },
  { name: "ASSCHER V4", slug: "asscher-v4" },
  { name: "BARION", slug: "barion" },
  { name: "BEIGNER SHILD", slug: "beigner-shild" },
  { name: "BAGUETTE", slug: "bugget" },
  { name: "BULGERY TRILLION", slug: "bulgery-trillion" },
  { name: "BULLET", slug: "bullet" },
  { name: "BULLET ROSE", slug: "bullet-rose" },
  { name: "BUTTON", slug: "button" },
  { name: "CADILEC 1", slug: "cadilec-1" },
  { name: "CALF 1", slug: "calf-1" },
  { name: "CALF 2", slug: "calf-2" },
  { name: "CALF BRILLIANT", slug: "calf-brillient" },
  { name: "CALF STEP", slug: "calf-step" },
  { name: "CBHA", slug: "cbha" },
  { name: "CC", slug: "cc" },
  { name: "CLCU", slug: "clcu" },
  { name: "CMB1", slug: "cmb1" },
  { name: "CRISS OVAL", slug: "criss-oval" },
  { name: "CT", slug: "ct" },
  { name: "CU H & A", slug: "cu-h-and-a" },
  { name: "CU H & A 1", slug: "cu-h-and-a-1" },
  { name: "CUSHION 2", slug: "cushion-2" },
  { name: "CUSHION ASHOKA", slug: "cushion-ashoka" },
  { name: "CUSHION D", slug: "cushion-d" },
  { name: "CUSHION FIRE", slug: "cushion-fire" },
  { name: "CUSHION JOGI", slug: "cushion-jogi" },
  { name: "CUSHION LAMOUR", slug: "cushion-lamour" },
  { name: "CUSHION ORIAN", slug: "cushion-orian" },
  { name: "CUSTOM ROUND", slug: "custom-round" },
  { name: "DIAMOND BRILLIANT", slug: "diamond-brillient" },
  { name: "DIAMOND STEP", slug: "diamond-step" },
  { name: "DUTCH MARQUISE", slug: "dutch-marquise" },
  { name: "EGG BRILLIANT", slug: "egg-brillietn" },
  { name: "EMERALD", slug: "emerald" },
  { name: "EMERALD CROWN ROSE", slug: "emerald-crown-rose" },
  { name: "EMERALD JP", slug: "emerald-jp" },
  { name: "EMERALD LAMOUR", slug: "emerald-lamour" },
  { name: "EPAULETTE", slug: "epuallet" },
  { name: "FANCY OVAL", slug: "fancy-oval" },
  { name: "FIVE POINTER", slug: "five-pointer" },
  { name: "FLAT CUSHION", slug: "flat-cushion" },
  { name: "FLOWER", slug: "flower" },
  { name: "FORTY OF JULY", slug: "fourty-of-july" },
  { name: "HALF MOON", slug: "half-moon" },
  { name: "HAMSA HAND", slug: "hamsa-hand" },
  { name: "HEART STEP 1", slug: "heart-step-1" },
  { name: "HEXA 2", slug: "hexa-2" },
  { name: "HEXA BRILLIENT", slug: "hexa-brillient" },
  { name: "HEXAGON", slug: "hexagon" },
  { name: "HIGH SPARK", slug: "high-speark" },
  { name: "H & O", slug: "h-and-o" },
  { name: "HX FLAT", slug: "hx-flat" },
  { name: "KITE", slug: "kite" },
  { name: "KITE MODIFIED", slug: "kite-modified" },
  { name: "KITE V4", slug: "kite-v4" },
  { name: "LAMOUR OVAL", slug: "lamour-oval" },
  { name: "LC ZIGZAG", slug: "lc-zigzag" },
  { name: "LEAF", slug: "leaf" },
  { name: "LEAF BRILLIENT", slug: "leaf-brillient" },
  { name: "LIPS", slug: "lips" },
  { name: "LONG CUSHION", slug: "long-cushion" },
  { name: "LONG CUSHION 1", slug: "long-cushion-1" },
  { name: "LONGS", slug: "longs" },
  { name: "LONG SHILD", slug: "long-shild" },
  { name: "LONG SHILD 1", slug: "long-shild-1" },
  { name: "LONG TRILLION", slug: "long-trillion" },
  { name: "LOZENGE", slug: "lozange" },
  { name: "LUMINISTAR", slug: "luministar" },
  { name: "MARQUISE PRO", slug: "marquise-pro" },
  { name: "MARQUISE ROSE", slug: "marquise-rose" },
  { name: "MARQUISE ROSE 2", slug: "marquise-rose-2" },
  { name: "MARQUISE STEP 1", slug: "marquise-step-1" },
  { name: "MARQUISE STEP 2", slug: "marquise-step-2" },
  { name: "MARQUISE STEP 3", slug: "marquise-step-3" },
  { name: "MARQUISE STEP 4", slug: "marquise-step-4" },
  { name: "MQ OV MIX", slug: "mq-ov-mix" },
  { name: "NULLIE SANDUK", slug: "nullie-sanduk" },
  { name: "OCTA 2", slug: "octa-2" },
  { name: "OCTA 3", slug: "octa-3" },
  { name: "OCTA 4", slug: "octa-4" },
  { name: "OCTA 5", slug: "octa-5" },
  { name: "OCTA CRISS", slug: "octa-criss" },
  { name: "OCTAGON", slug: "octagon" },
  { name: "OCTAGON BRILLIENT", slug: "octagon-brillient" },
  { name: "OCTAGON H & A", slug: "octagon-h-and-a" },
  { name: "OCTAGON STEP", slug: "octagon-step" },
  { name: "OCTA PEAR", slug: "octa-pear" },
  { name: "OLDMINE OVAL", slug: "oldmine-oval" },
  { name: "OLDMINE OVAL", slug: "oldmine-oval-2" },
  { name: "OLD MINE PEAR", slug: "old-mine-pear" },
  { name: "OVAL ORIAN", slug: "oval-orian" },
  { name: "OVAL ROSE 1", slug: "oval-rose-1" },
  { name: "OVAL STEP 1", slug: "oval-step-1" },
  { name: "OVAL STEP 2", slug: "oval-step-2" },
  { name: "PENTAGON", slug: "pantagon" },
  { name: "PANTH", slug: "panth" },
  { name: "PANTH 1", slug: "panth-1" },
  { name: "PANTH 2", slug: "panth-2" },
  { name: "PANTH 3", slug: "panth-3" },
  { name: "PEAR DROP", slug: "pear-drop" },
  { name: "PEAR LAMOUR", slug: "pear-lamour" },
  { name: "PEAR PRO", slug: "pear-pro" },
  { name: "PEAR ROSE 1", slug: "pear-rose-1" },
  { name: "PEAR STEP 1", slug: "pear-step-1" },
  { name: "PEAR STEP 2", slug: "pear-step-2" },
  { name: "PEAR STEP 3", slug: "pear-step-3" },
  { name: "PEAR STEP 4", slug: "pear-step-4" },
  { name: "PRINCESS CRISS", slug: "princess-criss" },
  { name: "PRINCESS STEP", slug: "princess-step" },
  { name: "PUKET", slug: "puket" },
  { name: "RADIANT M", slug: "radiant-m" },
  { name: "RADIANT ORIAN", slug: "radiant-orian" },
  { name: "RADIANT UNIQUE", slug: "radiant-unique" },
  { name: "RHOMBOID", slug: "romboid" },
  { name: "ROUND 1", slug: "round-1" },
  { name: "ROUND 18 ARROW", slug: "round-18-arrow" },
  { name: "ROUND 92", slug: "round-92" },
  { name: "ROUND BUBBLE", slug: "round-bubbel" },
  { name: "ROUND H & A", slug: "round-h-and-a" },
  { name: "ROUND ORIAN", slug: "round-orian" },
  { name: "ROUND PORTUGUESE", slug: "round-portuges" },
  { name: "ROUND STEP", slug: "round-step" },
  { name: "ROUND WHEEL", slug: "round-wheel" },
  { name: "ROUND HEART", slug: "roung-heart" },
  { name: "ROYAL ASSCHER", slug: "royal-asscher" },
  { name: "ROYAL CUSHION", slug: "royal-cushion" },
  { name: "ROYAL OVAL", slug: "royal-oval" },
  { name: "SHIELD", slug: "shild" },
  { name: "SIDE STONE", slug: "side-stone" },
  { name: "TAPPER", slug: "tapper" },
  { name: "TAPPER RAD MIX", slug: "tapper-rad-mix" },
  { name: "TRAPEZOID BRILLIENT", slug: "trapezoid-brillient" },
  { name: "TRAPEZOID JP", slug: "trapezoid-jp" },
  { name: "TRAPEZOID STEP", slug: "trapezoid-step" },
  { name: "TRIANGLE", slug: "triangle" },
  { name: "TRIANGLE 9", slug: "triangle-9" },
  { name: "TRILLION 1", slug: "trillion-1" },
  { name: "TRILLION FLAT", slug: "trillion-flat" },
  { name: "WHISTLE", slug: "wistle" },
];

/** The five stones that drift over the hero. `speed` is the parallax rate. */
const HERO = [
  { slug: "cushion-fire", speed: 0.16 },
  { slug: "asscher", speed: 0.34 },
  { slug: "pear-pro", speed: 0.3 },
  { slug: "marquise-step-2", speed: 0.42 },
  { slug: "heart-step-1", speed: 0.22 },
];

/** One cut per screen, in order, after the hero. */
const MOMENTS = [
  { name: "Antique Oval", slug: "antique-oval" },
  { name: "Ashoka", slug: "ashoka" },
  { name: "Cushion Lamour", slug: "cushion-lamour" },
  { name: "Marquise Rose", slug: "marquise-rose" },
  { name: "Old Mine Pear", slug: "old-mine-pear" },
  { name: "Trillion Flat", slug: "trillion-flat" },
];

/** "CU H & A" and "cu h & a" have to match, so punctuation is ignored. */
const norm = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

const pad = (n: number) => String(n).padStart(2, "0");

export default function CutLibrary() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Cut | null>(null);
  const [revealed, setRevealed] = useState<number[]>([]);
  const hero = useRef<HTMLDivElement | null>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const moments = useRef<(HTMLElement | null)[]>([]);

  const term = norm(query);
  const visible = useMemo(
    () => (term ? CUTS.filter((cut) => norm(cut.name).includes(term)) : CUTS),
    [term]
  );

  /* Hero parallax. Stops once the hero is well past, and never runs at all
     when the OS asks for reduced motion. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let queued = false;
    const paint = () => {
      queued = false;
      const box = hero.current?.getBoundingClientRect();
      if (!box || box.bottom < 0) return;
      /* Drift starts when the hero's top reaches the viewport top, not at the
         top of the document. Measured from the section's own position, the
         stones no longer fly up over the headline on a long page. */
      const past = Math.max(0, -box.top);
      layers.current.forEach((el, i) => {
        if (!el) return;
        /* Each stone stops at the top of the stage. That line is the copy's
           floor, so the stones can never cross behind the headline or sub. */
        const room = el.offsetTop || 0;
        const shift = Math.min(room, past * HERO[i].speed);
        el.style.transform = `translate3d(0,${(-shift).toFixed(1)}px,0)`;
      });
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    paint();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Reveal each cut as it arrives. */
  useEffect(() => {
    const nodes = moments.current.filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      setRevealed(nodes.map((_, i) => i));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = nodes.indexOf(entry.target as HTMLElement);
          io.unobserve(entry.target);
          if (index < 0) return;
          setRevealed((prev) => (prev.includes(index) ? prev : [...prev, index]));
        });
      },
      { threshold: 0.32 }
    );
    nodes.forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, []);

  /* Escape dismisses the card. */
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <section id="cut-library" className="cl" aria-labelledby="cl-headline">
      <div className="hero" ref={hero}>
        <div className="hero-copy">
          <p className="eyebrow">
            <i />
            The cut library
            <i />
          </p>
          <h2 className="serif cl-h1" id="cl-headline">
            Every cut is its own piece of work.
          </h2>
          <p className="sub">
            One hundred and forty-three shapes, each cut for its own light. Ask for it by name, and
            our CAD team works it into your piece.
          </p>
        </div>

        <div className="stage">
          {HERO.map((layer, i) => (
            <div
              key={layer.slug}
              className={`layer l${i + 1}`}
              ref={(el) => {
                layers.current[i] = el;
              }}
            >
              <img
                src={`/shapes/${layer.slug}.webp`}
                alt=""
                aria-hidden="true"
                decoding="async"
                width={360}
                height={360}
              />
            </div>
          ))}
        </div>

        <p className="hint">Scroll</p>
      </div>

      <div className="moments">
        {MOMENTS.map((moment, i) => (
          <article
            key={moment.slug}
            className={revealed.includes(i) ? "moment in" : "moment"}
            ref={(el) => {
              moments.current[i] = el;
            }}
          >
            <div className="stone">
              <img
                src={`/shapes/${moment.slug}.webp`}
                alt={`${moment.name} cut`}
                loading="lazy"
                decoding="async"
                width={360}
                height={360}
              />
            </div>
            <div className="caption">
              <h3 className="serif">{moment.name}</h3>
              <span className="rule" />
              <p className="num">
                {pad(i + 1)} <em>/</em> {CUTS.length}
              </p>
            </div>
          </article>
        ))}
      </div>

      <div className="lib">
        <div className="lib-head">
          <div>
            <h3 className="serif">The library</h3>
            <p className="sub2">{visible.length} cuts, by name.</p>
          </div>
          <label className="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.6-3.6" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a cut"
              autoComplete="off"
              aria-label="Find a cut by name"
            />
          </label>
        </div>

        <ul className="list" onMouseLeave={() => setActive(null)}>
          {visible.map((cut) => (
            <li key={cut.slug}>
              <button
                type="button"
                onMouseEnter={() => setActive(cut)}
                onFocus={() => setActive(cut)}
                onClick={() => setActive(cut)}
              >
                {cut.name}
              </button>
            </li>
          ))}
        </ul>

        {visible.length === 0 && (
          <p className="empty on">
            No cut by that name.{" "}
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
              Ask us
            </a>
          </p>
        )}
      </div>

      <div className={active ? "panel on" : "panel"} role="status" aria-live="polite">
        {active && (
          <>
            <img
              src={`/shapes/180/${active.slug}.webp`}
              alt=""
              width={180}
              height={180}
            />
            <div>
              <p className="pname serif">{active.name}</p>
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
                Ask about this cut
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
