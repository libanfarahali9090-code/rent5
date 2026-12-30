import { ChevronDown, LayoutGrid, List, MapPin, Search } from "lucide-react";
import Link from "next/link";
import Cards from "@/components/Cards";
import FilterSheet from "@/components/FilterSheet";
import MapView from "@/components/Map";
import { typeLabel } from "@/lib/i18n";
import { getText } from "@/lib/locale";
import { server } from "@/lib/supabase-server";
import { AMENITIES, CITIES, TYPES, type Listing } from "@/lib/types";

export type Query = { q?: string; type?: string; city?: string; min?: string; max?: string; beds?: string; baths?: string; am?: string | string[]; sort?: string; page?: string; view?: string };

/** Search results with filters and map. A category or city page fixes one of the filters. */
export default async function Explore({ s, path, title, intro, fixedType, fixedCity }: {
  s: Query; path: string; title: string; intro?: string; fixedType?: string; fixedCity?: (typeof CITIES)[number];
}) {
  const { t, locale } = await getText();
  const type = fixedType ?? s.type;
  const city = fixedCity?.name ?? CITIES.find((c) => c.name === s.city)?.name;
  const amenities = [s.am ?? []].flat();
  const db = await server();
  let q = db.from("listings").select("*", { count: "exact" }).eq("published", true).eq("blocked", false);
  const term = (s.q ?? "").replace(/[^\p{L}\p{M}\p{N} -]/gu, "").trim().slice(0, 60);
  if (term) q = q.or(`title.ilike.%${term}%,area.ilike.%${term}%`);
  if (type) q = q.eq("type", type);
  if (city) q = q.eq("city", city);
  if (Number(s.min)) q = q.gte("price", Number(s.min));
  if (Number(s.max)) q = q.lte("price", Number(s.max));
  if (Number(s.beds)) q = q.gte("beds", Number(s.beds));
  if (Number(s.baths)) q = q.gte("baths", Number(s.baths));
  if (amenities.length) q = q.contains("amenities", amenities);
  if (s.sort === "low" || s.sort === "high") q = q.order("price", { ascending: s.sort === "low" });
  else if (s.sort === "beds") q = q.order("beds", { ascending: false });
  else q = q.order("created_at", { ascending: false });
  const page = Math.max(1, Math.floor(Number(s.page)) || 1);
  const { data, count, error } = await q.range((page - 1) * 24, page * 24 - 1);
  if (error) throw new Error(error.message);
  const items = (data ?? []) as Listing[];
  const total = count ?? items.length;
  const link = (extra: Query) => ({ pathname: path, query: { ...s, ...extra } });
  const grid = s.view === "grid";
  const key = JSON.stringify(s);
  // Average of what is shown here; never an invented market figure
  const average = fixedCity && items.length >= 3 ? Math.round(items.reduce((a, l) => a + l.price, 0) / items.length) : 0;
  const focus = CITIES.find((c) => c.name === city)?.center;

  return (
    <>
      <div className="pagehead">
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
        {average > 0 && <p><b>Average rent of the {items.length} homes shown: ETB {average.toLocaleString("en")} / month</b></p>}
        {fixedCity && fixedCity.areas.length > 0 && (
          <p className="popular">{fixedCity.areas.map((a) => <Link key={a} href={link({ q: a, page: "1" })}>{a}</Link>)}</p>
        )}
      </div>

      <div className="results" id="results">
        <form className="box filters" action={path} key={key}>
          <input type="checkbox" id="show-filters" />
          <div className="row"><label htmlFor="show-filters" className="toggle">Filters <ChevronDown /></label><b className="title">Filters</b><Link href={path}>Clear all</Link></div>
          {s.view && <input type="hidden" name="view" value={s.view} />}
          <FilterSheet>
            <label>Area or title<input name="q" defaultValue={s.q} placeholder="e.g. Bole" /></label>
            {!fixedCity && <label>{t.city}<select name="city" defaultValue={s.city ?? ""}><option value="">{t.allCities}</option>{CITIES.map((c) => <option key={c.slug} value={c.name}>{locale === "am" ? c.am : c.name}</option>)}</select></label>}
            {!fixedType && <label>{t.category}<select name="type" defaultValue={s.type ?? ""}><option value="">{t.allTypes}</option>{TYPES.map((v) => <option key={v} value={v}>{typeLabel(t, v)}</option>)}</select></label>}
            <label>{t.minRent}<input name="min" type="number" min="0" defaultValue={s.min} /></label>
            <label>{t.maxRent}<input name="max" type="number" min="1" defaultValue={s.max} /></label>
            {fixedType !== "Commercial" && <label>Bedrooms<select name="beds" defaultValue={s.beds ?? "0"}><option value="0">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option></select></label>}
            <label>Bathrooms<select name="baths" defaultValue={s.baths ?? "0"}><option value="0">Any</option><option value="1">1+</option><option value="2">2+</option></select></label>
            <fieldset><legend>Amenities</legend>{AMENITIES.map((a) => <label key={a}><input type="checkbox" name="am" value={a} defaultChecked={amenities.includes(a)} /> {a}</label>)}</fieldset>
            <label>Sort by<select name="sort" defaultValue={s.sort ?? "new"}><option value="new">Newest</option><option value="low">Lowest price</option><option value="high">Highest price</option><option value="beds">Most bedrooms</option></select></label>
            <button className="btn"><Search /> {t.search}</button>
          </FilterSheet>
        </form>

        <section>
          <div className="row">
            <h2>{total} {total === 1 ? "property" : "properties"}</h2>
            <span className="views">
              <Link href={link({ view: "list" })} aria-label="List view" className={grid ? "" : "on"}><List /></Link>
              <Link href={link({ view: "grid" })} aria-label="Grid view" className={grid ? "on" : ""}><LayoutGrid /></Link>
            </span>
          </div>
          <Cards items={items} className={grid ? "" : "list"} empty={t.noHomes} />
          <p className="row">
            {page > 1 ? <Link className="btn alt" href={link({ page: String(page - 1) })}>Previous</Link> : <span />}
            {total > page * 24 && <Link className="btn alt" href={link({ page: String(page + 1) })}>Next</Link>}
          </p>
        </section>

        <aside className="mapside">
          <div className="maphead"><h3><MapPin /> Map</h3><span>{items.filter((l) => l.lat != null && l.lng != null).length} on the map</span></div>
          <MapView start={focus} fit={!focus} pins={items.map(({ id, title, price, lat, lng }) => ({ id, title, price, lat, lng }))} />
        </aside>
      </div>
    </>
  );
}
