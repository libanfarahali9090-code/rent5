import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteListing, report, requestBooking, sendMessage } from "@/app/actions";
import MapView from "@/components/Map";
import Submit from "@/components/Submit";
import { session } from "@/lib/supabase-server";
import { eur, type Listing } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

const load = cache(async (id: string) => {
  const { db, user } = await session();
  const { data } = await db.from("listings").select("*, profiles!listings_owner_id_fkey(name)").eq("id", Number(id) || 0).maybeSingle();
  return { listing: data as (Listing & { profiles: { name: string } | null }) | null, user };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { listing: l } = await load((await params).id);
  return l ? { title: l.title, description: `${l.type} in ${l.area}, ${l.city}: ${eur(l.price)} per month`,
    openGraph: { images: l.photos.slice(0, 1) } } : {};
}

export default async function Page({ params }: Props) {
  const { listing: l, user } = await load((await params).id);
  if (!l) notFound();
  const mine = user?.id === l.owner_id;
  const id = <input type="hidden" name="listing_id" value={l.id} />;
  return (
    <>
      <p><Link href="/">← Back</Link></p>
      {l.blocked && <div className="box">This listing is hidden by a moderator.</div>}
      <div className="two">
        <section>
          <div className="gal">{l.photos.map((p) => <img key={p} src={p} alt={`Photo of ${l.title}`} />)}</div>
          <h1>{l.title}</h1>
          <p className="m">{l.area}, {l.city} · {l.type} · {l.beds} bed · {l.baths} bath · {l.size} m² · Listed by {l.profiles?.name}</p>
          <div className="chips">{l.amenities.map((a) => <span key={a}>{a}</span>)}</div>
          <p className="bubble">{l.description}</p>
          <p className="m">Rent reference index: {l.reference_index || "not provided"}<br />Property ID / registry number: {l.registry_number || "not provided"}</p>
          {l.lat != null && l.lng != null && <MapView pins={[{ id: l.id, title: l.title, price: l.price, lat: l.lat, lng: l.lng }]} center={[l.lng, l.lat]} zoom={14} />}
        </section>
        <aside className="box">
          <div><span className="price">{eur(l.price)}</span> / month</div>
          <p>Legal deposit: {eur(l.type === "Commercial" ? l.price * 2 : l.price)}</p>
          {mine ? (
            <>
              <Link className="btn" href={`/listings/${l.id}/edit`}>Edit listing</Link>{" "}
              <form action={deleteListing} className="inline"><input type="hidden" name="id" value={l.id} /><Submit className="btn alt" confirmText="Delete this listing?">Delete</Submit></form>
            </>
          ) : !user ? (
            <Link className="btn" href="/login">Log in to book or message</Link>
          ) : (
            <>
              <form action={requestBooking} className="stack">{id}
                <label>Move-in<input type="date" name="move_in" required /></label>
                <label>Move-out<input type="date" name="move_out" required /></label>
                <label>Why do you need a temporary home?<input name="reason" minLength={3} maxLength={500} required /></label>
                <Submit>Request to book</Submit>
              </form>
              <form action={sendMessage} className="stack">{id}<input type="hidden" name="renter_id" value={user.id} />
                <label>Message the landlord<textarea name="body" maxLength={2000} required /></label>
                <Submit className="btn alt">Send</Submit>
              </form>
              <details><summary>Report listing</summary>
                <form action={report} className="stack">{id}<label>What is wrong?<input name="reason" minLength={3} maxLength={500} required /></label><Submit className="btn alt">Send report</Submit></form>
              </details>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
