export type CutKeyed = {
  id: string;
  code: string | null;
  name: string;
  slug: string | null;
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A readable URL per cut. A stored slug wins; otherwise the name is used, and where two
 * names slugify the same the cut code is appended so the URLs stay unique.
 */
export function cutSlugs(cuts: CutKeyed[]): Map<string, string> {
  const base = (c: CutKeyed) => (c.slug && c.slug.trim() ? c.slug.trim() : slugify(c.name || c.code || c.id));
  const counts = new Map<string, number>();
  for (const c of cuts) {
    const b = base(c);
    counts.set(b, (counts.get(b) || 0) + 1);
  }
  const out = new Map<string, string>();
  for (const c of cuts) {
    const b = base(c);
    const duplicate = (counts.get(b) || 0) > 1;
    out.set(c.id, duplicate && c.code ? `${b}-${slugify(c.code)}` : b);
  }
  return out;
}

export function cutSlug(cuts: CutKeyed[], cut: CutKeyed): string {
  return cutSlugs(cuts).get(cut.id) || slugify(cut.name || cut.code || cut.id);
}
