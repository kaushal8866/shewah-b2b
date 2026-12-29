import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { supabasePublic } from "@/lib/supabasePublic";
import { cutSlugs } from "@/lib/cutSlug";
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

async function resolve(
  rawKey: string,
): Promise<{ cut: Cut | null; href: string | null; moved: boolean }> {
  const key = safeKey(rawKey);
  if (!key) return { cut: null, href: null, moved: false };
  const cuts = await getCuts();
  const slugs = cutSlugs(cuts);
  const lower = key.toLowerCase();
  const cut =
    cuts.find((c) => (slugs.get(c.id) || "").toLowerCase() === lower) ||
    cuts.find((c) => (c.slug || "").toLowerCase() === lower) ||
    cuts.find((c) => (c.code || "").toLowerCase() === lower) ||
    cuts.find((c) => c.id === key) ||
    null;
  if (cut) return { cut, href: slugs.get(cut.id) || null, moved: false };

  // A slug this cut used to have, from before it was renamed. Answer with a
  // permanent redirect to where the cut lives now, so the old link keeps
  // working and search engines follow it.
  const moved = cuts.find((c) => formerSlugs(c).some((s) => s.toLowerCase() === lower));
  if (moved) return { cut: moved, href: slugs.get(moved.id) || null, moved: true };
  return { cut: null, href: null, moved: false };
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
  const { cut, href } = await resolve(decodeURIComponent(params.slug));
  if (!cut) return { title: "Cut not found | Shewah" };
  const url = `${SITE}/cuts/${href || cut.id}`;
  return {
    title: `${cut.name}${cut.code ? ` (${cut.code})` : ""} | Shewah`,
    description: `${cut.name}, from the Shewah cut library. Ask about this cut on WhatsApp.`,
    alternates: { canonical: url },
    openGraph: { title: cut.name, url, siteName: "Shewah" },
  };
}

export default async function CutPage({ params }: { params: { slug: string } }) {
  const { cut, href, moved } = await resolve(decodeURIComponent(params.slug));
  if (moved && href) permanentRedirect(`/cuts/${href}`);
  if (!cut) notFound();

  const attrs = (cut.attributes || {}) as Record<string, unknown>;
  const facts = FACT_LABELS.filter(([k]) => {
    const v = attrs[k];
    return typeof v === "string" ? v.trim().length > 0 : typeof v === "number";
  }).map(([k, label]) => ({ label, value: String(attrs[k]) }));
  const image = cut.photo_urls && cut.photo_urls[0] ? cut.photo_urls[0] : null;
  const ask = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
    `I would like to ask about ${cut.name}${cut.code ? ` (${cut.code})` : ""} from the cut library.`
  )}`;

  return (
    <main className="cuts-page">
      <div className="cuts-single">
        <div className="cuts-single-image">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={cut.name} />
          ) : (
            <span className="cuts-card-blank" aria-hidden="true" />
          )}
        </div>

        <div>
          <h1 className="cuts-single-name">{cut.name}</h1>
          {cut.code ? <p className="cuts-single-code">{cut.code}</p> : null}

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

          {cut.description && cut.description.trim() ? <p className="cuts-note">{cut.description}</p> : null}

          <a className="cuts-ask" href={ask} target="_blank" rel="noopener noreferrer">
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
