import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { supabasePublic } from "@/lib/supabasePublic";
import { cutSlugs } from "@/lib/cutSlug";
import MEASURED from "@/components/business/cut-table-data.json";
import "@/components/cuts/cuts.css";

export const revalidate = 3600;

const SITE = "https://shewah.co";
const WHATSAPP = "919662266360";

type Cut = {
  id: string;
  code: string | null;
  name: string;
  slug: string | null;
  photo_urls: string[] | null;
  description: string | null;
  attributes: Record<string, unknown> | null;
};

/**
 * The measured cut table, the same file the library table on /business draws
 * from. Per cut it holds the proportion as a ratio (r, always 1 or more), the
 * aspect the silhouette was drawn at (wr), the facet word where there is one,
 * and the silhouette trace. Everything on this page that is not in the product
 * record comes from here, so nothing on the page is asserted beyond what the
 * site already holds.
 */
type Measured = { n: string; s: string; r: number; f: string | null; wr: number; g: string };
const MEASURED_ROWS = MEASURED as Measured[];
const MEASURED_BY_SLUG = new Map(MEASURED_ROWS.map((row) => [row.s.toLowerCase(), row]));

const FACT_LABELS: Array<[string, string]> = [
  ["ratio", "Ratio"],
  ["dimensions", "Dimensions"],
  ["facets", "Facets"],
  ["facet", "Facets"],
  ["suits", "What it suits"],
];

function safeKey(raw: string): string | null {
  return /^[A-Za-z0-9._-]{1,80}$/.test(raw) ? raw : null;
}

async function getCuts(): Promise<Cut[]> {
  const { data, error } = await supabasePublic
    .from("products")
    .select("id, code, name, slug, photo_urls, description, attributes")
    .ilike("category", "cuts")
    .eq("is_active", true);

  if (error) {
    // A failed query must surface as an error, never as a cached "cut not found".
    throw new Error(`[cuts] products query failed: ${error.message}`);
  }

  return (data || []) as Cut[];
}

function formerSlugs(c: Cut): string[] {
  const attrs = (c.attributes || {}) as Record<string, unknown>;
  const list = attrs.former_slugs;
  return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string") : [];
}

/**
 * The measurement for this cut. A cut is matched on the slug it answers on
 * today, then on any address it used to answer on (the measured table was
 * captured before fifteen names were corrected), then on its name.
 */
function measureFor(slug: string | null, former: string[], name: string): Measured | null {
  const keys = [slug, ...former].filter((k): k is string => Boolean(k && k.trim()));
  for (const key of keys) {
    const hit = MEASURED_BY_SLUG.get(key.trim().toLowerCase());
    if (hit) return hit;
  }
  const wanted = name.trim().toLowerCase();
  return MEASURED_ROWS.find((row) => row.n.trim().toLowerCase() === wanted) || null;
}

function ratioText(ratio: number): string {
  return `${ratio.toFixed(2)} : 1`;
}

/**
 * A stone drawn square. "1.00 long for every 1 wide, or 1.00 wide for every 1
 * long" is true and tells a reader nothing, so a square reads as a square.
 */
function isSquare(ratio: number): boolean {
  return Math.abs(ratio - 1) < 0.015;
}

/** The description carries the proportion line; keep whatever else it says. */
function noteBeyondRatio(description: string | null): string {
  return (description || "")
    .replace(/^\s*Proportion\s+[\d.]+\s*:\s*[\d.]+\.?\s*/i, "")
    .trim();
}

type Resolved = {
  cut: Cut | null;
  href: string | null;
  moved: boolean;
  cuts: Cut[];
  slugs: Map<string, string>;
};

async function resolve(rawKey: string): Promise<Resolved> {
  const key = safeKey(rawKey);
  if (!key) return { cut: null, href: null, moved: false, cuts: [], slugs: new Map() };
  const cuts = await getCuts();
  const slugs = cutSlugs(cuts);
  const lower = key.toLowerCase();
  const cut =
    cuts.find((c) => (slugs.get(c.id) || "").toLowerCase() === lower) ||
    cuts.find((c) => (c.slug || "").toLowerCase() === lower) ||
    cuts.find((c) => (c.code || "").toLowerCase() === lower) ||
    cuts.find((c) => c.id === key) ||
    null;
  if (cut) return { cut, href: slugs.get(cut.id) || null, moved: false, cuts, slugs };

  // A slug this cut used to have, from before it was renamed. Answer with a
  // permanent redirect to where the cut lives now, so the old link keeps
  // working and search engines follow it.
  const moved = cuts.find((c) => formerSlugs(c).some((s) => s.toLowerCase() === lower));
  if (moved) return { cut: moved, href: slugs.get(moved.id) || null, moved: true, cuts, slugs };
  return { cut: null, href: null, moved: false, cuts, slugs };
}

/** The three cuts closest to this one by proportion, linked at their live address. */
function nearest(
  cuts: Cut[],
  slugs: Map<string, string>,
  self: Cut,
  ratio: number,
): Array<{ cut: Cut; href: string; ratio: number }> {
  const others: Array<{ cut: Cut; href: string; ratio: number }> = [];
  for (const c of cuts) {
    if (c.id === self.id) continue;
    const href = slugs.get(c.id);
    if (!href) continue;
    const m = measureFor(c.slug, formerSlugs(c), c.name);
    if (!m) continue;
    others.push({ cut: c, href, ratio: m.r });
  }
  return others
    .sort((a, b) => Math.abs(a.ratio - ratio) - Math.abs(b.ratio - ratio) || a.ratio - b.ratio)
    .slice(0, 3);
}

export async function generateStaticParams() {
  // Pre-render every cut at build time. The cut pages are the most-crawled URLs on the
  // site (143 and rising) and their tree reads nothing per-request, so there is no reason
  // for them to render on demand. Unknown keys still resolve at request time because
  // dynamicParams stays true, so old codes and raw ids keep working.
  const cuts = await getCuts();
  const slugs = cutSlugs(cuts);
  return cuts
    .map((c) => slugs.get(c.id) || c.slug || c.code || c.id)
    .filter((slug): slug is string => Boolean(slug))
    .map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { cut, href, cuts, slugs } = await resolve(decodeURIComponent(params.slug));
  if (!cut) return { title: "Cut not found | Shewah" };
  const url = `${SITE}/cuts/${href || cut.id}`;
  const measured = measureFor(cut.slug, formerSlugs(cut), cut.name);
  const code = cut.code ? ` (${cut.code})` : "";
  const near = measured ? nearest(cuts, slugs, cut, measured.r) : [];

  // Each cut describes itself from its own numbers: its proportion both ways,
  // and the cuts closest to it. No shared sentence with the name swapped in,
  // and no ordinal - many cuts share a ratio, so a rank would be a tie-break
  // dressed up as a fact.
  const description = measured
    ? `${cut.name}${code}: ${
        isSquare(measured.r)
          ? `the same length and width, ${ratioText(measured.r)}`
          : `${measured.r.toFixed(2)} long for every 1 wide, ${(1 / measured.r).toFixed(
              2,
            )} wide for every 1 long`
      }.${
        near.length ? ` Nearest proportions in the library: ${near.map((n) => n.cut.name).join(", ")}.` : ""
      }`
    : `${cut.name}${code}, from the Shewah cut library. Ask about this cut on WhatsApp.`;

  return {
    title: `${cut.name}${code} | Shewah`,
    description,
    alternates: { canonical: url },
    openGraph: { title: cut.name, description, url, siteName: "Shewah" },
  };
}

export default async function CutPage({ params }: { params: { slug: string } }) {
  const { cut, href, moved, cuts, slugs } = await resolve(decodeURIComponent(params.slug));
  if (moved && href) permanentRedirect(`/cuts/${href}`);
  if (!cut) notFound();

  const attrs = (cut.attributes || {}) as Record<string, unknown>;
  const facts = FACT_LABELS.filter(([k]) => {
    const v = attrs[k];
    return typeof v === "string" ? v.trim().length > 0 : typeof v === "number";
  }).map(([k, label]) => ({ label, value: String(attrs[k]) }));

  const measured = measureFor(cut.slug, formerSlugs(cut), cut.name);
  const note = noteBeyondRatio(cut.description);
  const neighbours = measured ? nearest(cuts, slugs, cut, measured.r) : [];
  const image = cut.photo_urls && cut.photo_urls[0] ? cut.photo_urls[0] : null;
  const pageUrl = `${SITE}/cuts/${href || cut.id}`;
  const ask = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
    `I would like to ask about ${cut.name}${cut.code ? ` (${cut.code})` : ""} from the cut library.`
  )}`;

  // A defined term, not a product: the name, the library code and the image,
  // inside the library it belongs to. No price, no offer, no availability.
  const definedTerm = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: cut.name,
    termCode: cut.code || undefined,
    url: pageUrl,
    description: measured
      ? `${cut.name} cut, proportion ${ratioText(measured.r)}: ${measured.r.toFixed(
          2,
        )} long for every 1 wide.`
      : `${cut.name} cut from the Shewah cut library.`,
    image: image || undefined,
    inDefinedTermSet: {
      "@type": "DefinedTermSet",
      name: "Shewah cut library",
      url: `${SITE}/cuts`,
    },
  };

  return (
    <main className="cuts-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTerm) }}
      />
      <div className="cuts-single">
        <div className="cuts-single-image">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={
                measured
                  ? `${cut.name} cut, proportion ${ratioText(measured.r)}`
                  : `${cut.name} cut`
              }
            />
          ) : (
            <span className="cuts-card-blank" aria-hidden="true" />
          )}
        </div>

        <div>
          <h1 className="cuts-single-name">{cut.name}</h1>
          {cut.code ? <p className="cuts-single-code">{cut.code}</p> : null}

          {measured ? (
            <ul className="cuts-facts">
              <li>
                <span className="cuts-fact-label">Proportion</span>
                <span>{ratioText(measured.r)}</span>
              </li>
            </ul>
          ) : null}

          {facts.length > 0 ? (
            <ul className="cuts-facts">
              {facts.map((f) => (
                <li key={f.label}>
                  <span className="cuts-fact-label">{f.label}</span>
                  <span>{f.value}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {measured ? (
            <p className="cuts-note">
              {isSquare(measured.r)
                ? `${ratioText(measured.r)} means the stone is the same length and width.`
                : `${ratioText(measured.r)} means ${measured.r.toFixed(2)} long for every 1 wide, or ${(
                    1 / measured.r
                  ).toFixed(2)} wide for every 1 long.`}
            </p>
          ) : null}

          {note ? <p className="cuts-note">{note}</p> : null}

          {neighbours.length > 0 ? (
            <p className="cuts-note" style={{ marginTop: 22 }}>
              Nearest in proportion:{" "}
              {neighbours.map((n, i) => (
                <span key={n.cut.id}>
                  {i > 0 ? ", " : ""}
                  <Link
                    href={`/cuts/${n.href}`}
                    style={{ color: "#1C1A17", textDecoration: "underline", textUnderlineOffset: 3 }}
                  >
                    {n.cut.name}
                  </Link>{" "}
                  ({ratioText(n.ratio)})
                </span>
              ))}
              .
            </p>
          ) : null}

          {measured ? (
            <p className="cuts-note">
              <Link
                href="/learn"
                style={{ color: "#1C1A17", textDecoration: "underline", textUnderlineOffset: 3 }}
              >
                How light behaves inside a stone
              </Link>{" "}
              is traced on the light test.
            </p>
          ) : null}

          <a
            className="cuts-ask"
            href={ask}
            target="_blank"
            rel="noopener noreferrer"
            style={{ marginTop: 28 }}
          >
            Ask about this cut
          </a>

          <div>
            <Link className="cuts-back" href="/cuts">
              All cuts
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
