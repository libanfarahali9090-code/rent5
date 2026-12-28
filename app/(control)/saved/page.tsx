import Link from "next/link";
import Cards from "@/components/Cards";
import MapView from "@/components/Map";
import Towns from "@/components/Towns";
import { typeLabel } from "@/lib/i18n";
import { getText } from "@/lib/locale";
import { requireUser } from "@/lib/supabase-server";
import { TYPES, type Listing } from "@/lib/types";

export const metadata = { title: "Saved homes" };

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const { db } = await requireUser();
  const { t, locale } = await getText();
  const { data } = await db.from("favorites").select("listings!favorites_listing_id_fkey(*)");
  const all = ((data ?? []) as unknown as { listings: Listing | null }[]).flatMap((r) => (r.listings ? [r.listings] : []));
  const cities = (await db.from("listings").select("city").eq("published", true).eq("blocked", false).limit(1000)).data ?? [];
  const items = type ? all.filter((l) => l.type === type) : all;
  const pins = items.filter((l) => l.lat != null && l.lng != null);

  return (
    <>
      <h1>Saved homes</h1>
      <nav className="chipbar" aria-label="Filter by type">
        <Link href="/saved" className={type ? "" : "on"}>All<b>{all.length}</b></Link>
        {TYPES.map((v) => {
          const n = all.filter((l) => l.type === v).length;
          return n > 0 && <Link key={v} href={{ pathname: "/saved", query: { type: v } }} className={type === v ? "on" : ""}>{typeLabel(t, v)}<b>{n}</b></Link>;
        })}
      </nav>
      <Cards items={items} empty={<>No saved homes here yet. Tap the heart on a home to save it. <Link href="/properties">Explore homes</Link></>} />
      {pins.length > 0 && (
        <>
          <div className="row"><h2>Your saved homes on the map</h2><Link href="/properties">Explore all</Link></div>
          <MapView center={[pins[0].lng!, pins[0].lat!]} pins={pins.map(({ id, title, price, lat, lng }) => ({ id, title, price, lat, lng }))} />
        </>
      )}
      <h2>{t.cities}</h2>
      <Towns found={(cities as { city: string }[]).map((r) => r.city)} t={t} locale={locale} limit={4} />
    </>
  );
}
