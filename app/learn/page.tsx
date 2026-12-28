import type { Metadata } from "next";
import Link from "next/link";
import LightTest from "@/components/learn/LightTest";
import FourNumbers from "@/components/learn/FourNumbers";
import StoreHeader from "@/components/d2c/StoreHeader";
import "@/components/learn/learn.css";

const SITE = "https://shewah.co";
const PAGE_URL = `${SITE}/learn`;

export const metadata: Metadata = {
  title: "Why two triple-excellent diamonds don't look the same",
  description:
    "An interactive light test: two round brilliants graded triple excellent, traced ray by ray. Drag the pavilion angle and watch where the light leaves the stone.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Why two triple-excellent diamonds don't look the same",
    description:
      "Drag the pavilion angle on a traced cross-section and watch the light change direction. A real 2D ray trace, and what it can and cannot tell you.",
    url: PAGE_URL,
    siteName: "Shewah",
    type: "article",
  },
};

const FAQ = [
  {
    q: "Can two diamonds both graded triple excellent look different?",
    a: "Yes. GIA states that each cut grade represents a range of proportion sets and face-up appearances, not a single point. Two stones at opposite ends of the same grade can return light differently while both carrying EX for cut, polish and symmetry.",
  },
  {
    q: "What pavilion angle is inside an Excellent round brilliant grade?",
    a: "The proportions usually published for an Excellent round brilliant are a table of 52% to 62%, a crown angle of 31.5 to 36.5 degrees, a pavilion angle of 40.6 to 41.8 degrees and a total depth of 58.6% to 64.1%.",
  },
  {
    q: "What is total internal reflection in a diamond?",
    a: "Diamond has a refractive index of about 2.417, which puts its critical angle at 24.44 degrees. Light inside the stone that strikes a pavilion facet at a steeper angle than that is reflected back into the stone instead of passing out of it. That reflection is what sends light back up through the crown.",
  },
  {
    q: "Does a better cut grade always mean a brighter diamond?",
    a: "No. A cut grade describes proportions, polish and symmetry against a set of ranges. It does not measure the light a particular stone returns, and it says nothing about tint, growth method or how the stone was photographed.",
  },
  {
    q: "What should a jeweller ask for before buying a made-to-order stone?",
    a: "Ask for the four proportion numbers, not just the grade: table, crown angle, pavilion angle and depth. Then ask for video of the actual stone in ordinary light, because a studio photograph is lit to flatter.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": PAGE_URL,
      url: PAGE_URL,
      name: "Why two triple-excellent diamonds don't look the same",
      description:
        "An interactive ray-traced light test showing how two round brilliants inside the same cut grade return light differently.",
      isPartOf: { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: "Shewah" },
      about: { "@id": `${SITE}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: "Learn", item: PAGE_URL },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#faq`,
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function LearnPage() {
  return (
    <>
      <StoreHeader />
      <main id="learn">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="mast">
        <div className="wrap">
          <p className="eyebrow">
            <i />
            The light test
            <i />
          </p>
          <h1 className="serif">Both triple excellent. Where the light comes back out isn&rsquo;t in the grade.</h1>
          <p className="lede">
            Two round brilliants, same grade, same table, same crown. One pavilion angle you can move.
            Every line is a ray traced through the stone with Snell&rsquo;s law, not a drawing of one. Neither
            stone is better than the other here. That is the point.
          </p>
        </div>
      </header>

      <section className="lt wrap">
        <LightTest />

        <div className="method">
          <b>What this is.</b> A two-dimensional slice through the middle of a round brilliant: table, two
          crown facets, two pavilion facets. Seven parallel rays enter perpendicular to the table and are
          traced with Snell&rsquo;s law at every facet, reflecting whenever they strike an internal facet at
          more than the critical angle. Refractive index 2.417, critical angle 24.44&deg;. A ray counts as
          reaching the viewer if it leaves through the table or crown within 25&deg; of vertical.
          <br />
          <br />
          <b>What it is not.</b> A real round brilliant has 57 or 58 facets and is lit from every direction at
          once. This slice cannot tell you how bright a stone is, and it is not a grading result. Laboratories
          trace thousands of rays across the whole three-dimensional stone to model that, and even they are
          modelling rather than measuring.
          <br />
          <br />
          <b>What it cannot tell you.</b> Which of these two stones is better. A slice, and even a coarse
          faceted model, does not reproduce the proportions the trade prefers; that needs the full 57-facet
          stone traced across every viewing and lighting angle, which is what a laboratory does. What this
          does show is narrower and still worth knowing: two stones inside one grade do not return light the
          same way, and the certificate has no field for that.
        </div>
      </section>

      <FourNumbers />

      <article className="prose">
        <h2 className="serif">Why two diamonds with the same grade don&rsquo;t look the same</h2>
        <p>
          A cut grade is a range, not a score. GIA says it plainly: each grade &ldquo;represents a range of
          proportion sets and face-up appearances&rdquo;, and because of that, &ldquo;individuals have the
          freedom to choose which particular appearance they prefer within the grade range.&rdquo; Two stones
          can both read EX, EX, EX on a certificate and still put light in different places.
        </p>

        <h3>The four numbers behind the three letters</h3>
        <p>
          For a round brilliant, the proportions usually published against an Excellent grade are a table of
          52% to 62%, a crown angle of 31.5&deg; to 36.5&deg;, a pavilion angle of 40.6&deg; to 41.8&deg; and a
          total depth of 58.6% to 64.1%. Every combination inside those windows is an Excellent stone. That
          is a wide set of stones, and the narrower target a careful cutter works to is tighter still: a
          table of 53% to 58%, a crown of 34&deg; to 35&deg;, a pavilion of 40.5&deg; to 41&deg;.
        </p>
        <p>
          The pavilion is where the light is actually returned. Diamond&rsquo;s refractive index of about 2.417
          gives it a critical angle of 24.44&deg;, and light inside the stone that meets a pavilion facet more
          steeply than that bounces back inside instead of leaving. Move the pavilion angle and you move where
          that returning light ends up: up through the table towards the person holding it, or out through the
          crown at an angle that misses them.
        </p>

        <h3>What a certificate does not tell you</h3>
        <ul>
          <li>Where in the grade range the stone actually sits, unless the report prints the proportions.</li>
          <li>Whether the light it returns is aimed at the buyer or past them.</li>
          <li>Tint, growth method and any post-growth treatment, which live on a different part of the report.</li>
          <li>What the stone looks like in daylight, as opposed to under the light it was photographed in.</li>
        </ul>

        <h3>What to ask for instead</h3>
        <p>
          Ask for the four numbers, not just the grade. Ask what the stone does in ordinary light, and ask for
          video of the actual stone rather than a stock image. A photograph is lit to flatter; a video in a
          window is harder to stage.
        </p>
        <p>
          Shewah quotes each job on WhatsApp, with the gold, the labour and the stone cost broken out. If you
          want the proportions of a specific stone before you commit, ask for them and they will be sent.
        </p>

        <p className="source">
          Sources: GIA, <a href="https://www.gia.edu/gia-about/4cs-cut">4Cs: Cut</a> for the statement that a
          grade covers a range of proportion sets. The proportion ranges quoted above are the GIA Excellent
          windows as published in{" "}
          <a href="https://www.whiteflash.com/a-cut-above-diamonds/specifications-and-qualifications/">
            Whiteflash&rsquo;s A CUT ABOVE specifications
          </a>
          , which lists GIA&rsquo;s Excellent bands beside the tighter proportions its own stones must meet.
          Refractive index and critical angle from standard optical values for diamond at 589 nm.
        </p>

      </article>

      <section className="payoff">
        <h2 className="serif">No report tells you how the stone looks.</h2>
        <p>
          It will tell you the grade, the proportions, the colour and the clarity. It will not tell you what
          the stone does in the light of your own shop window, which is the only place your customer ever
          sees it.
        </p>
        <p>
          So ask for video of the actual stone, in ordinary light, before it ships. Not a photograph, not the
          stock image on a listing. A phone camera and a window is enough to tell you most of what the
          certificate cannot.
        </p>
        <a
          className="payoff-cta"
          href="https://wa.me/919662266360?text=Hi%20Shewah%2C%20can%20you%20send%20video%20of%20the%20actual%20stone%20before%20it%20ships%3F"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ask for the video on WhatsApp
        </a>
        <p className="payoff-note">Shewah quotes each job on WhatsApp, stone by stone.</p>
        <p className="source">
          <Link href="/business">See the cuts Shewah works in &rarr;</Link>
        </p>
      </section>
    </main>
    </>
  );
}
