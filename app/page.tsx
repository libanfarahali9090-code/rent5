import Link from "next/link";
import Cards from "@/components/Cards";
import MapView from "@/components/Map";
import { server } from "@/lib/supabase-server";
import { CITY, TYPES, type Listing } from "@/lib/types";

type Query = { q?: string; type?: string; max?: string; beds?: string; sort?: string; page?: string };

export default async function Home({ searchParams }: { searchParams: Promise<Query> }) {
  const s = await searchParams;
  const db = await server();
  let q = db.from("listings").select("*", { count: "exact" }).eq("published", true).eq("blocked", false);
  const term = (s.q ?? "").replace(/[^\p{L}\p{N} -]/gu, "").trim();
  if (term) q = q.or(`title.ilike.%${term}%,area.ilike.%${term}%`);
  if (s.type) q = q.eq("type", s.type);
  if (Number(s.max)) q = q.lte("price", Number(s.max));
  if (Number(s.beds)) q = q.gte("beds", Number(s.beds));
  q = s.sort === "low" || s.sort === "high" ? q.order("price", { ascending: s.sort === "low" }) : q.order("created_at", { ascending: false });
  const page = Math.max(1, Math.floor(Number(s.page)) || 1);
  const { data, count, error } = await q.range((page - 1) * 24, page * 24 - 1);
  if (error) throw new Error(error.message);
  const items = (data ?? []) as Listing[];
  const link = (n: number) => ({ pathname: "/", query: { ...s, page: n } });
  return (
    <>
      <section className="hero"><h1>Find your space. Feel at home.</h1><p>Monthly rentals in {CITY}.</p></section>
      <form className="box search" key={JSON.stringify(s)}>
        <label>Area or title<input name="q" defaultValue={s.q} /></label>
        <label>Type<select name="type" defaultValue={s.type ?? ""}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Max price (€)<input name="max" type="number" min="1" defaultValue={s.max} /></label>
        <label>Bedrooms<select name="beds" defaultValue={s.beds ?? "0"}><option value="0">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option></select></label>
        <label>Sort<select name="sort" defaultValue={s.sort ?? "new"}><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
        <button className="btn">Search</button>
      </form>
      <h2>{count ?? items.length} properties found</h2>
      <MapView pins={items.map(({ id, title, price, lat, lng }) => ({ id, title, price, lat, lng }))} />
      <Cards items={items} empty="No homes yet. Try other filters, or list the first one." />
      <p className="row">
        {page > 1 ? <Link className="btn alt" href={link(page - 1)}>Previous</Link> : <span />}
        {(count ?? 0) > page * 24 && <Link className="btn alt" href={link(page + 1)}>Next</Link>}
      </p>
    </>
  );
}
