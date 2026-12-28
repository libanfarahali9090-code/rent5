import { Bell, Building2, ChevronRight, CircleHelp, Heart, KeyRound, LogOut, MapPin, MessageCircle, PlusCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { logOut, setBooking, setStatus } from "@/app/actions";
import Submit from "@/components/Submit";
import { State } from "@/lib/status";
import { requireUser } from "@/lib/supabase-server";
import { BOOKING_ENABLED, money, type Booking, type Listing, type Message } from "@/lib/types";

export const metadata = { title: "Dashboard" };

function Decide({ id, status, label }: { id: number; status: string; label: string }) {
  return (
    <form action={setBooking} className="inline">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={status} />
      <Submit className="btn alt">{label}</Submit>{" "}
    </form>
  );
}

const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Move({ id, status, label }: { id: number; status: string; label: string }) {
  return (
    <form action={setStatus} className="inline">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={status} />
      <Submit className="btn alt">{label}</Submit>
    </form>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { db, user } = await requireUser();
  const [profile, mine, books, favs, msgs, unread] = await Promise.all([
    db.from("profiles").select("name").eq("id", user.id).maybeSingle(),
    db.from("listings").select("*").eq("owner_id", user.id).order("created_at", { ascending: false }),
    db.from("bookings").select("*, listings!bookings_listing_id_fkey(title,owner_id,area,city,photos), profiles!bookings_renter_id_fkey(name)").order("created_at", { ascending: false }),
    db.from("favorites").select("listings!favorites_listing_id_fkey(*)"),
    db.from("messages").select("*, listings!messages_listing_id_fkey(title), profiles!messages_renter_id_fkey(name)").order("created_at", { ascending: false }).limit(200),
    db.from("notifications").select("id", { count: "exact", head: true }).eq("read", false),
  ]);

  const name: string = profile.data?.name ?? "there";
  const listings = (mine.data ?? []) as Listing[];
  // Staff can read every booking; this page is only about your own
  const all = ((books.data ?? []) as Booking[]).filter((b) => b.renter_id === user.id || b.listings?.owner_id === user.id);
  const got = all.filter((b) => b.listings?.owner_id === user.id);
  const sent = all.filter((b) => b.renter_id === user.id);
  const saved = ((favs.data ?? []) as unknown as { listings: Listing | null }[]).flatMap((r) => (r.listings ? [r.listings] : []));

  const threads = new Map<string, Message>();
  for (const m of (msgs.data ?? []) as Message[]) {
    const k = `${m.listing_id}/${m.renter_id}`;
    if (!threads.has(k)) threads.set(k, m);
  }

  const today = new Date().toISOString().slice(0, 10);
  const confirmed = all.filter((b) => b.status === "approved" && b.move_out >= today).sort((a, b) => a.move_in.localeCompare(b.move_in));
  const next = confirmed[0];

  const rows = (list: Booking[], owner: boolean) => list.length === 0 ? <div className="box">None yet.</div> : list.map((b) => (
    <div className="box row" key={b.id}>
      <span>
        <Link href={`/listings/${b.listing_id}`}>{b.listings?.title}</Link><br />
        {day(b.move_in)} to {day(b.move_out)} <span className={`status ${b.status}`}>{b.status}</span><br />
        <span className="m">{owner ? `From ${b.profiles?.name}: ` : "Your reason: "}{b.reason}</span>
      </span>
      <span>
        {owner && b.status === "requested" && <><Decide id={b.id} status="approved" label="Approve" /><Decide id={b.id} status="declined" label="Decline" /></>}
        {!owner && (b.status === "requested" || b.status === "approved") && <Decide id={b.id} status="cancelled" label="Cancel" />}
        <Link href={`/messages/${b.listing_id}/${b.renter_id}`}>Message</Link>
      </span>
    </div>
  ));

  const row = (href: string, Icon: typeof Heart, label: string, note: string) => (
    <Link href={href}><i><Icon /></i><span>{label}<small>{note}</small></span><ChevronRight /></Link>
  );

  return (
    <>
        <div className="profile phone">
          <div className="member">
            <span className="avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
            <div><h1>{name}</h1><p>{user.email}</p></div>
          </div>
          <div className="rows">
            {row("#listings", Building2, "My listings", `${listings.length} in total`)}
            {row("/saved", Heart, "Saved homes", `${saved.length} saved`)}
            {row("/messages", MessageCircle, "Messages", `${threads.size} conversation${threads.size === 1 ? "" : "s"}`)}
            {row("/notifications", Bell, "Notifications", `${unread.count ?? 0} unread`)}
            {row("/listings/new", PlusCircle, "Add a property", "Free to list")}
            {row("/reset", KeyRound, "Password", "Change your password")}
            {row("/support", CircleHelp, "Help requests", "Ask us or report a problem")}
            {row("/verify", ShieldCheck, "Verify identity", "Get a badge on your listings")}
            <form action={logOut}><button><i><LogOut /></i><span>Log out</span></button></form>
          </div>
          <div className="helpcard">
            <h2>Looking for a home?</h2>
            <p>Search by city, type and monthly rent.</p>
            <Link className="btn gold" href="/properties">Explore homes</Link>
          </div>
        </div>
        <h1 className="wideonly">Welcome back, {name}!</h1>
        <p className="m wideonly">Here’s what’s happening with your rentals.</p>
        {error && <p className="box error" role="alert">{error}</p>}
        {!!unread.count && <Link className="box note new wideonly" href="/notifications">You have {unread.count} new notification{unread.count > 1 ? "s" : ""}.</Link>}

        <div className="stats tiles4 wideonly">
          <a className="box" href="#listings"><b>{listings.length}</b>Your listings</a>
          <Link className="box" href="/saved"><b>{saved.length}</b>Saved homes</Link>
          <Link className="box" href="/messages"><b>{threads.size}</b>Conversations</Link>
          <a className="box" href="#listings"><b>{listings.filter((l) => l.published && !l.blocked).length}</b>Live now</a>
        </div>

        <div className={`cols2${BOOKING_ENABLED ? "" : " wideonly"}`}>
          {BOOKING_ENABLED && (
          <section className="box">
            <h2>Next booking</h2>
            {next ? (
              <div className="next">
                {next.listings?.photos[0] ? <img src={next.listings.photos[0]} alt="" /> : <div className="noimg" />}
                <div>
                  <h3>{next.listings?.title}</h3>
                  <p className="m"><MapPin /> {next.listings?.area}, {next.listings?.city}</p>
                  <span className="status approved">Confirmed</span>
                  <p>{day(next.move_in)} to {day(next.move_out)}</p>
                  <Link className="btn" href={`/listings/${next.listing_id}`}>View details</Link>{" "}
                  <Link className="btn alt" href={`/messages/${next.listing_id}/${next.renter_id}`}>Message</Link>
                </div>
              </div>
            ) : <p>No confirmed booking yet. <Link href="/">Browse homes</Link></p>}
          </section>
          )}

          <section className="box">
            <div className="row"><h2>Messages</h2><Link href="/messages">View all</Link></div>
            {threads.size === 0 && <p>No messages yet.</p>}
            {[...threads].slice(0, 3).map(([k, m]) => (
              <Link key={k} className="thread" href={`/messages/${k}`}>
                <b>{m.renter_id === user.id ? m.listings?.title : m.profiles?.name}</b>
                <span className="m">{m.body.slice(0, 70)}</span>
              </Link>
            ))}
          </section>
        </div>

        {BOOKING_ENABLED && (
          <>
            <h2 id="bookings">Requests for your homes</h2>{rows(got, true)}
            <h2>Your booking requests</h2>{rows(sent, false)}
          </>
        )}
        <div className="row"><h2 id="listings">Your listings</h2><Link className="btn" href="/listings/new"><PlusCircle /> Add a property</Link></div>
        <div className="box table">
          {listings.length === 0 && <p><Link href="/listings/new">Add your first listing</Link></p>}
          {listings.map((l) => (
            <div className="item" key={l.id}>
              {l.photos[0] ? <img src={l.photos[0]} alt="" /> : <span className="noimg" />}
              <div>
                <Link href={`/listings/${l.id}`}>{l.title}</Link>
                <span className="m">{l.area}, {l.city} · {money(l.price)}</span>
                <State h={l} />
                {l.status === "rejected" && <span className="m">Reason: {l.rejection_reason}</span>}
              </div>
              <div className="acts">
                <Link className="btn alt" href={`/listings/${l.id}/edit`}>Edit</Link>
                {l.status === "published" && <><Move id={l.id} status="paused" label="Pause" /><Move id={l.id} status="unavailable" label="Mark rented" /></>}
                {(l.status === "paused" || l.status === "unavailable") && <Move id={l.id} status="published" label="Make live" />}
                {l.status === "archived"
                  ? <Move id={l.id} status={(l as Listing & { approved_at: string | null }).approved_at ? "published" : "draft"} label="Restore" />
                  : <Move id={l.id} status="archived" label="Archive" />}
              </div>
            </div>
          ))}
        </div>

        <div className="box safety"><b><ShieldCheck /> Stay safe</b><br />Never send money before you have seen the home and checked who the landlord is.</div>
        {process.env.NEXT_PUBLIC_CONTACT_EMAIL && <p className="m">Support email: {process.env.NEXT_PUBLIC_CONTACT_EMAIL}</p>}
    </>
  );
}
