import type { Metadata } from "next";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { cutSlugs } from "@/lib/cutSlug";
import "@/components/cuts/cuts.css";

export const dynamic = "force-dynamic";

const SITE = "https://shewah.co";

export const metadata: Metadata = {
  title: "The cut library | Shewah",
  description:
    "Every diamond cut Shewah works with, one page each: the shape, its ratio, and how to ask about it.",
  alternates: { canonical: `${SITE}/cuts` },
};

export type Cut = {
  id: string;
  code: string | null;
  name: string;
  slug: string | null;
  photo_urls: string[] | null;
};

async function getCuts(): Promise<Cut[]> {
  const { data } = await supabaseAdmin
    .from("products")
    .select("id, code, name, slug, photo_urls")
    .ilike("category", "cuts")
    .eq("is_active", true)
    .order("name", { ascending: true });
  return (data || []) as Cut[];
}

export default async function CutsPage() {
  const cuts = await getCuts();
  const slugs = cutSlugs(cuts);

  return (
    <main className="cuts-page">
      <header className="cuts-head">
        <p className="cuts-eyebrow">The cut library</p>
        <h1 className="cuts-title">Every cut we make, one page each.</h1>
        <p className="cuts-lede">
          A cut is a shape and a set of proportions. Each one below has its own page, so a single
          cut can be sent to a customer, or found on its own.
        </p>
      </header>

      {cuts.length === 0 ? (
        <p className="cuts-empty">The library is being added to. Ask us about a specific cut in the meantime.</p>
      ) : (
        <ul className="cuts-grid">
          {cuts.map((cut) => (
            <li key={cut.id} className="cuts-card">
              <Link href={`/cuts/${slugs.get(cut.id)}`} className="cuts-card-link">
                <span className="cuts-card-image">
                  {cut.photo_urls && cut.photo_urls[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cut.photo_urls[0]} alt={cut.name} loading="lazy" />
                  ) : (
                    <span className="cuts-card-blank" aria-hidden="true" />
                  )}
                </span>
                <span className="cuts-card-name">{cut.name}</span>
                {cut.code ? <span className="cuts-card-code">{cut.code}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
