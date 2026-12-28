import Link from "next/link";
import type { Locale, Text } from "@/lib/i18n";
import { CITIES } from "@/lib/types";

/** City tiles with real listing counts, busiest first. */
export default function Towns({ found, t, locale, limit = 8 }: { found: string[]; t: Text; locale: Locale; limit?: number }) {
  const counts = new Map<string, number>();
  for (const city of found) counts.set(city, (counts.get(city) ?? 0) + 1);
  const cities = [...CITIES].sort((a, b) => (counts.get(b.name) ?? 0) - (counts.get(a.name) ?? 0)).slice(0, limit);
  return (
    <div className="towns">
      {cities.map((c) => (
        <Link key={c.slug} href={`/ethiopia/${c.slug}`}>
          {/* The city's name in the other script, as the tile's artwork */}
          <i aria-hidden="true" lang={locale === "am" ? "en" : "am"}>{locale === "am" ? c.name : c.am}</i>
          <b>{locale === "am" ? c.am : c.name}</b>
          {counts.has(c.name) && <span>{counts.get(c.name)} {counts.get(c.name) === 1 ? t.homeCount : t.homesCount}</span>}
        </Link>
      ))}
    </div>
  );
}
