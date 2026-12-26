import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import "@/components/cuts/cuts.css";

export const dynamic = "force-dynamic";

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

async function getCut(key: string): Promise<Cut | null> {
  const { data } = await supabaseAdmin
    .from("products")
    .select("id, code, name, slug, photo_urls, description, attributes")
    .ilike("category", "cuts")
    .eq("is_active", true)
    .eq("d2c_status", "published")
    .or(`slug.eq.${key},code.eq.${key},id.eq.${key}`)
    .limit(1);
  const row = Array.isArray(data) ? data[0] : data;
  return (row as Cut) || null;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const key = safeKey(decodeURIComponent(params.slug));
  const cut = key ? await getCut(key) : null;
  if (!cut) return { title: "Cut not found | Shewah" };
  const url = `${SITE}/cuts/${cut.slug || cut.id}`;
  return {
    title: `${cut.name}${cut.code ? ` (${cut.code})` : ""} | Shewah`,
    description: `${cut.name}, from the Shewah cut library. Ask about this cut on WhatsApp.`,
    alternates: { canonical: url },
    openGraph: { title: cut.name, url, siteName: "Shewah" },
  };
}

export default async function CutPage({ params }: { params: { slug: string } }) {
  const key = safeKey(decodeURIComponent(params.slug));
  if (!key) notFound();
  const cut = await getCut(key);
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
