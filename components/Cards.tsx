import { Bath, BedDouble, Heart, MapPin, Ruler } from "lucide-react";
import Link from "next/link";
import { toggleFavorite } from "@/app/actions";
import { typeLabel } from "@/lib/i18n";
import { money, type Listing } from "@/lib/types";
import { getText } from "@/lib/locale";
import { session } from "@/lib/supabase-server";

export default async function Cards({ items, empty, className = "" }: { items: Listing[]; empty: React.ReactNode; className?: string }) {
  const { db, user } = await session();
  const { t, locale } = await getText();
  const favs = new Set<number>();
  if (user) (await db.from("favorites").select("listing_id")).data?.forEach((f) => favs.add(f.listing_id));
  return (
    <div className={`grid ${className}`}>
      {items.length === 0 && <div className="box">{empty}</div>}
      {items.map((l) => (
        <article className="card" key={l.id}>
          <Link href={`/listings/${l.id}`}>
            {l.photos[0] ? <img src={l.photos[0]} alt={l.title} loading="lazy" /> : <div className="noimg" />}
          </Link>
          <span className="tag">{locale === "am" ? typeLabel(t, l.type) : l.type}</span>
          <form action={toggleFavorite}>
            <input type="hidden" name="id" value={l.id} />
            <input type="hidden" name="saved" value={favs.has(l.id) ? "1" : "0"} />
            <button className="fav" aria-label={favs.has(l.id) ? "Remove from saved" : "Save"}><Heart fill={favs.has(l.id) ? "currentColor" : "none"} /></button>
          </form>
          <div>
            <h3><Link href={`/listings/${l.id}`}>{l.title}</Link></h3>
            <p className="m where"><MapPin /> {l.area}, {l.city}</p>
            <div className="specs">
              {l.type !== "Commercial" && <span><BedDouble /> {l.beds} {t.beds}</span>}
              <span><Bath /> {l.baths} {t.baths}</span>
              <span><Ruler /> {l.size} m²</span>
            </div>
            <div className="cardfoot">
              <span><span className="price">{money(l.price, locale)}</span> <span className="m">/ {t.perMonth}</span></span>
              <Link className="btn" href={`/listings/${l.id}`}>{t.details}</Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
