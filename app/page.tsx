import { ArrowRight, Building2, ChevronDown, Flag, CalendarRange, MapPin, MessageCircle, Search } from "lucide-react";
import Link from "next/link";
import Cards from "@/components/Cards";
import MapView from "@/components/Map";
import { server } from "@/lib/supabase-server";
import { AMENITIES, CITY, TYPES, type Listing } from "@/lib/types";

type Query = { q?: string; type?: string; min?: string; max?: string; beds?: string; am?: string | string[]; sort?: string; page?: string };

const CATEGORIES = [
  ["Room", "Rooms", "room"], ["Apartment", "Apartments", "apartment"], ["House", "Houses", "house"],
  ["Shared room", "Shared rooms", "shared"], ["Studio", "Studios", "studio"], ["Commercial", "Commercial", "commercial"],
];

export default async function Home({ searchParams }: { searchParams: Promise<Query> }) {
  const s = await searchParams;
  const amenities = [s.am ?? []].flat();
  const db = await server();
  let q = db.from("listings").select("*", { count: "exact" }).eq("published", true).eq("blocked", false);
  const term = (s.q ?? "").replace(/[^\p{L}\p{N} -]/gu, "").trim();
  if (term) q = q.or(`title.ilike.%${term}%,area.ilike.%${term}%`);
  if (s.type) q = q.eq("type", s.type);
  if (Number(s.min)) q = q.gte("price", Number(s.min));
  if (Number(s.max)) q = q.lte("price", Number(s.max));
  if (Number(s.beds)) q = q.gte("beds", Number(s.beds));
  if (amenities.length) q = q.contains("amenities", amenities);
  q = s.sort === "low" || s.sort === "high" ? q.order("price", { ascending: s.sort === "low" }) : q.order("created_at", { ascending: false });
  const page = Math.max(1, Math.floor(Number(s.page)) || 1);
  const { data, count, error } = await q.range((page - 1) * 24, page * 24 - 1);
  if (error) throw new Error(error.message);
  const items = (data ?? []) as Listing[];
  const total = count ?? items.length;
  const link = (n: number) => ({ pathname: "/", query: { ...s, page: n } });
  return (
    <>
      <section className="hero">
        <span className="eyebrow"><MapPin /> {CITY}, Spain</span>
        <h1>Find your perfect rental home</h1>
        <p>Rooms, studios, apartments and houses for monthly stays.</p>

        {/* key: refresh the fields when the address changes */}
        <form id="search" action="/" className="search" key={"s" + JSON.stringify(s)}>
          <label><MapPin /><span>Where<input name="q" defaultValue={s.q} placeholder="Area, e.g. Ruzafa" /></span></label>
          <label><Building2 /><span>Property type<select name="type" defaultValue={s.type ?? ""}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></span></label>
          <button className="btn cta"><Search /> Search</button>
        </form>

        <div className="popular">
          <span>Popular:</span>
          {["Ruzafa", "Benimaclet", "Ciutat Vella"].map((a) => <Link key={a} href={{ pathname: "/", query: { q: a }, hash: "results" }}>{a}</Link>)}
        </div>
      </section>

      <nav className="tiles" aria-label="Property types">
        {CATEGORIES.map(([type, label, img]) => (
          <Link key={type} href={{ pathname: "/", query: { type } }} className={s.type === type ? "on" : ""}>
            <img src={`/cat/${img}.jpg`} alt="" /><span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="results" id="results">
        <aside className="box filters" key={"f" + JSON.stringify(s)}>
          <input type="checkbox" id="show-filters" />
          <div className="row"><label htmlFor="show-filters" className="toggle">Filters <ChevronDown /></label><b className="title">Filters</b><Link href="/">Clear all</Link></div>
          <div className="fields stack">
            <label>Minimum price (€)<input form="search" name="min" type="number" min="0" defaultValue={s.min} /></label>
            <label>Maximum price (€)<input form="search" name="max" type="number" min="1" defaultValue={s.max} /></label>
            <label>Bedrooms<select form="search" name="beds" defaultValue={s.beds ?? "0"}><option value="0">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option></select></label>
            <fieldset><legend>Amenities</legend>{AMENITIES.map((a) => <label key={a}><input form="search" type="checkbox" name="am" value={a} defaultChecked={amenities.includes(a)} /> {a}</label>)}</fieldset>
            <label>Sort by<select form="search" name="sort" defaultValue={s.sort ?? "new"}><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
            <button form="search" className="btn">Apply filters</button>
          </div>
        </aside>

        <section>
          <h2>{total} {total === 1 ? "property" : "properties"} found</h2>
          <Cards items={items} className="list" empty="No homes yet. Try other filters, or list the first one." />
          <p className="row">
            {page > 1 ? <Link className="btn alt" href={link(page - 1)}>Previous</Link> : <span />}
            {total > page * 24 && <Link className="btn alt" href={link(page + 1)}>Next</Link>}
          </p>
        </section>

        <aside className="mapside">
          <div className="maphead"><h3><MapPin /> Map view</h3><span>{items.filter((l) => l.lat != null && l.lng != null).length} on the map</span></div>
          <MapView pins={items.map(({ id, title, price, lat, lng }) => ({ id, title, price, lat, lng }))} />
        </aside>
      </div>

      <section className="trust" aria-label="Renting with RentSpace">
        <div className="box"><MessageCircle /><h3>Ask before you visit</h3><p>Message the landlord on the site and agree a time to see the home.</p></div>
        <div className="box"><CalendarRange /><h3>Monthly lets</h3><p>Request stays of more than 31 days and up to 12 months.</p></div>
        <div className="box"><Flag /><h3>Report a listing</h3><p>Something looks wrong? Report it, and an administrator can hide it.</p></div>
      </section>

      <section className="promo">
        <div>
          <h2>Have a place to rent?</h2>
          <p>Add photos, set your price and receive booking requests from renters.</p>
        </div>
        <Link className="btn" href="/listings/new">List your property <ArrowRight /></Link>
      </section>
    </>
  );
}
