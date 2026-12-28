import { ArrowLeft, Bath, BedDouble, MessageCircle, Navigation, Ruler, Droplet, Shield, Sofa, Zap, Car, CookingPot, Flame, MapPin, PawPrint, Snowflake, Sun, Trees, Wifi, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteListing, report, requestBooking, sendMessage } from "@/app/actions";
import Gallery from "@/components/Gallery";
import Share from "@/components/Share";
import MapView from "@/components/Map";
import Submit from "@/components/Submit";
import { fieldsFor } from "@/lib/fields";
import { State } from "@/lib/status";
import { session } from "@/lib/supabase-server";
import { BOOKING_ENABLED, money, type Listing } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  Furnished: Sofa, Water: Droplet, Electricity: Zap, Security: Shield,
  "Wi-Fi": Wifi, AC: Snowflake, Heating: Flame, Kitchen: CookingPot, Parking: Car, Garden: Trees, Balcony: Sun, "Pets allowed": PawPrint,
};

type Props = { params: Promise<{ id: string }> };

const load = cache(async (id: string) => {
  const { db, user } = await session();
  const { data } = await db.from("listings").select("*, profiles!listings_owner_id_fkey(name,created_at)").eq("id", Number(id) || 0).maybeSingle();
  return { listing: data as (Listing & { profiles: { name: string; created_at: string } | null }) | null, user };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { listing: l } = await load((await params).id);
  return l ? { title: l.title, description: `${l.type} in ${l.area}, ${l.city}: ${money(l.price)} per month`,
    openGraph: { images: l.photos.slice(0, 1) } } : {};
}

export default async function Page({ params }: Props) {
  const { listing: l, user } = await load((await params).id);
  if (!l) notFound();
  const mine = user?.id === l.owner_id;
  const id = <input type="hidden" name="listing_id" value={l.id} />;
  const host = l.profiles?.name ?? "Landlord";
  const hasMap = l.lat != null && l.lng != null;
  const details = fieldsFor(l.type).filter((f) => l.details?.[f.key] != null);
  return (
    <>
      <p className="crumbs"><Link href="/">Home</Link> › <Link href={{ pathname: "/properties", query: { type: l.type } }}>{l.type}</Link> › {l.area}</p>
      {l.blocked && <div className="box">This listing is hidden by a moderator.</div>}
      {mine && l.status === "rejected" && <div className="box error">Not approved: {l.rejection_reason} <Link href={`/listings/${l.id}/edit`}>Edit and send again</Link></div>}
      {mine && l.status === "pending" && <div className="box">Waiting for an administrator to review it. Only you and administrators can see it.</div>}
      <div className="two detail">
        <section>
          <div className="phero">
            <Link className="back" href="/properties" aria-label="Back to search"><ArrowLeft /></Link>
            <Gallery photos={l.photos} title={l.title} />
          </div>

          <div className="headline">
            <div className="row"><span className="badge">{l.type}</span>{mine && <State h={l} />}</div>
            <h1>{l.title}</h1>
            <p className="m where"><MapPin /> {l.area}, {l.city}</p>
            <p><span className="price">{money(l.price)}</span> <span className="m">/ month</span></p>
            <div className="specs">
              {l.type !== "Commercial" && <span><BedDouble /> {l.beds} {l.beds === 1 ? "bed" : "beds"}</span>}
              <span><Bath /> {l.baths} {l.baths === 1 ? "bath" : "baths"}</span>
              <span><Ruler /> {l.size} m²</span>
            </div>
            <div className="actionbar">
              {!mine && <a className="btn" href="#book"><MessageCircle /> Message the landlord</a>}
              {hasMap && <a className="btn alt" href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`} target="_blank" rel="noreferrer"><Navigation /> <span>Get directions</span></a>}
              <Share title={l.title} />
            </div>
          </div>

          <nav className="tabs" aria-label="Sections">
            <a href="#overview">Overview</a>{l.amenities.length > 0 && <a href="#amenities">Amenities</a>}{hasMap && <a href="#location">Location</a>}<a href="#landlord">Landlord</a>
          </nav>

          <h2 id="overview">Overview</h2>
          <p className="bubble">{l.description || "No description yet."}</p>
          {l.registry_number && <p className="m">Property reference: {l.registry_number}</p>}

          {details.length > 0 && (
            <>
              <h2>Details</h2>
              <dl className="box facts">
                {details.map((f) => <div key={f.key}><dt>{f.label}</dt><dd>{f.kind === "check" ? "Yes" : f.key === "deposit" ? money(Number(l.details[f.key])) : String(l.details[f.key])}</dd></div>)}
              </dl>
            </>
          )}

          {l.amenities.length > 0 && (
            <>
              <h2 id="amenities">Amenities</h2>
              <div className="amenities">{l.amenities.map((a) => {const Icon = ICONS[a]; return <div key={a}><span aria-hidden="true">{Icon && <Icon />}</span>{a}</div>; })}</div>
            </>
          )}

          {hasMap && (
            <>
              <h2 id="location">Location</h2>
              <MapView pins={[{ id: l.id, title: l.title, price: l.price, lat: l.lat, lng: l.lng }]} center={[l.lng!, l.lat!]} zoom={14} />
              <p><a className="btn alt wide" href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`} target="_blank" rel="noreferrer"><Navigation /> Get directions</a></p>
            </>
          )}

          <h2 id="landlord">Landlord</h2>
          <div className="box host">
            <span className="avatar" aria-hidden="true">{host.slice(0, 1).toUpperCase()}</span>
            <span><b>Hosted by {host}</b><br /><span className="m">{l.profiles ? `Member since ${new Date(l.profiles.created_at).getUTCFullYear()}` : ""}</span></span>
          </div>
        </section>

        <aside className="box panel" id="book">
          <div className="row"><span><span className="price">{money(l.price)}</span> / month</span></div>
          <p className="m">Agree the advance payment and other terms with the landlord, in a written contract.</p>
          {mine ? (
            <div className="stack">
              <Link className="btn wide" href={`/listings/${l.id}/edit`}>Edit listing</Link>
              <form action={deleteListing}><input type="hidden" name="id" value={l.id} /><Submit className="btn alt wide" confirmText="Delete this listing?">Delete</Submit></form>
            </div>
          ) : !user ? (
            <Link className="btn wide" href="/login">Log in to contact the landlord</Link>
          ) : (
            <>
              {BOOKING_ENABLED && (
              <>
              <form action={requestBooking} className="stack">{id}
                <div className="dates">
                  <label>Move-in<input type="date" name="move_in" required /></label>
                  <label>Move-out<input type="date" name="move_out" required /></label>
                </div>
                <label>Why do you need a temporary home?<input name="reason" minLength={3} maxLength={500} required /></label>
                <Submit className="btn wide">Request to book</Submit>
              </form>
              </>
              )}
              <p className="m">No payment is taken on this site. Never send money before you have seen the home.</p>
              <form action={sendMessage} className="stack">{id}<input type="hidden" name="renter_id" value={user.id} />
                <label>Message the landlord<textarea name="body" maxLength={2000} required /></label>
                <Submit className="btn wide">Contact landlord</Submit>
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
