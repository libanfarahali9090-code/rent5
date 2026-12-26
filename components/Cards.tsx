import { ArrowRight, Heart } from "lucide-react";
import Link from "next/link";
import { toggleFavorite } from "@/app/actions";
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
          <form action={toggleFavorite}>
            <input type="hidden" name="id" value={l.id} />
            <input type="hidden" name="saved" value={favs.has(l.id) ? "1" : "0"} />
            <button className="fav" aria-label={favs.has(l.id) ? "Remove from saved" : "Save"}><Heart fill={favs.has(l.id) ? "currentColor" : "none"} /></button>
          </form>
          <div>
            <span className="price">{money(l.price, locale)}</span> / {t.perMonth}
            <h3><Link href={`/listings/${l.id}`}>{l.title}</Link></h3>
            <div className="m">{l.area}, {l.city} · {l.beds} {t.beds} · {l.baths} {t.baths} · {l.size} m²</div>
            <div className="chips">{l.amenities.slice(0, 4).map((a) => <span key={a}>{a}</span>)}</div>
            <Link className="btn view" href={`/listings/${l.id}`}>{t.details} <ArrowRight /></Link>
          </div>
        </article>
      ))}
    </div>
  );
}
