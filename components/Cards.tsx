import { Bath, BedDouble, MapPin, Ruler } from "lucide-react";
import { ViewTransition } from "react";
import FavButton from "@/components/FavButton";
import IntentLink from "@/components/IntentLink";
import { blurStyle } from "@/lib/blur";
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
          <IntentLink href={`/listings/${l.id}`}>
            {l.photos[0] ? <ViewTransition name={`photo-${l.id}`}><img src={l.photos[0]} alt={l.title} loading="lazy" style={blurStyle(l.photos[0])} /></ViewTransition> : <div className="noimg" />}
          </IntentLink>
          <span className="tag">{locale === "am" ? typeLabel(t, l.type) : l.type}</span>
          <FavButton id={l.id} saved={favs.has(l.id)} />
          <div>
            <h3><IntentLink href={`/listings/${l.id}`}>{l.title}</IntentLink></h3>
            <p className="m where"><MapPin /> {l.area}, {l.city}</p>
            <div className="specs">
              {l.type !== "Commercial" && <span><BedDouble /> {l.beds} {t.beds}</span>}
              <span><Bath /> {l.baths} {t.baths}</span>
              <span><Ruler /> {l.size} m²</span>
            </div>
            <div className="cardfoot">
              <span><span className="price">{money(l.price, locale)}</span> <span className="m">/ {t.perMonth}</span></span>
              <IntentLink className="btn" href={`/listings/${l.id}`}>{t.details}</IntentLink>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
