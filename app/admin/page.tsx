import { Building2, CircleCheck, Flag, History, LayoutDashboard, List, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { dismissReports, setBlocked } from "@/app/actions";
import Submit from "@/components/Submit";
import { fieldsFor } from "@/lib/fields";
import { State } from "@/lib/status";
import type { Listing } from "@/lib/types";
import { requireUser } from "@/lib/supabase-server";
import { Listings, Members, type Home, type Person } from "./Lists";
import { CountUp, Tabs } from "./Motion";
import { Decide, Photos } from "./Review";
import "./admin.css";

export const metadata = { title: "Admin" };

type Reported = { id: number; title: string; area: string; price: number; photos: string[]; blocked: boolean; status: string };
type Report = { id: number; listing_id: number; reason: string; created_at: string; listings: Reported | null; profiles: { name: string } | null };
type Stat = { id: number; owner_id: string; title: string; type: string; city: string; area: string; price: number; status: string; blocked: boolean; photos: string[]; created_at: string; profiles: { name: string } | null };
type Review = { id: number; listing_id: number; decision: string; reason: string; created_at: string; listings: { title: string } | null; profiles: { name: string } | null };

const ZONE = "Africa/Addis_Ababa";
const birr = (n: number) => `ETB ${n.toLocaleString("en")}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: ZONE });
const key = (d: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(d));

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { db, user } = await requireUser();
  const [me, allowed] = await Promise.all([db.from("profiles").select("name").eq("id", user.id).maybeSingle(), db.rpc("is_admin")]);
  if (allowed.data !== true || !me.data) notFound();
  const { error } = await searchParams;

  const [waiting, reportRows, stats, people, roles, reviews] = await Promise.all([
    db.from("listings").select("*, profiles!listings_owner_id_fkey(name)", { count: "exact" }).eq("status", "pending").order("updated_at").limit(20),
    db.from("reports").select("*, listings!reports_listing_id_fkey(id,title,area,price,photos,blocked,status), profiles!reports_user_id_fkey(name)")
      .order("created_at", { ascending: false }).limit(200),
    db.from("listings").select("id,owner_id,title,type,city,area,price,status,blocked,photos,created_at, profiles!listings_owner_id_fkey(name)", { count: "exact" })
      .order("created_at", { ascending: false }).limit(1000),
    db.from("profiles").select("id,name,created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(1000),
    db.from("user_roles").select("user_id,role").limit(3000),
    db.from("listing_reviews").select("*, listings!listing_reviews_listing_id_fkey(title), profiles!listing_reviews_reviewer_id_fkey(name)")
      .order("created_at", { ascending: false }).limit(30),
  ]);
  const failed = [waiting, reportRows, stats, people, roles, reviews].find((r) => r.error);

  const pending = (waiting.data ?? []) as (Listing & { profiles: { name: string } | null })[];
  const waitingCount = waiting.count ?? 0;
  const all = (stats.data ?? []) as unknown as Stat[];
  const members = (people.data ?? []) as { id: string; name: string; created_at: string }[];

  // One card per reported home, newest report first
  const grouped = new Map<number, Report[]>();
  for (const r of (reportRows.data ?? []) as Report[]) grouped.set(r.listing_id, [...(grouped.get(r.listing_id) ?? []), r]);
  const open = [...grouped.values()].filter((g) => g[0].listings && !g[0].listings.blocked);
  const handled = [...grouped.values()].filter((g) => g[0].listings?.blocked);

  const live = all.filter((l) => l.status === "published" && !l.blocked);
  const hidden = all.filter((l) => l.blocked).length;

  // The last 14 days, oldest first
  const days = Array.from({ length: 14 }, (_, n) => new Date(Date.now() - (13 - n) * 864e5));
  const trend = days.map((d) => ({
    label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: ZONE }),
    homes: all.filter((l) => key(l.created_at) === key(d)).length,
    people: members.filter((m) => key(m.created_at) === key(d)).length,
  }));
  const top = Math.max(1, ...trend.flatMap((t) => [t.homes, t.people]));

  const group = (rows: Stat[], by: (l: Stat) => string) => rows.reduce((m, l) => m.set(by(l), [...(m.get(by(l)) ?? []), l]), new Map<string, Stat[]>());
  const types = [...group(all, (l) => l.type)].map(([name, rows]) => [name, rows.length] as const).sort((a, b) => b[1] - a[1]);
  const rents = [...group(live, (l) => l.city)].map(([city, rows]) => [city, Math.round(rows.reduce((a, l) => a + l.price, 0) / rows.length), rows.length] as const)
    .sort((a, b) => b[2] - a[2]).slice(0, 6);
  const dearest = Math.max(1, ...rents.map((r) => r[1]));

  const homes: Home[] = all.map((l) => ({ id: l.id, title: l.title, type: l.type, city: l.city, area: l.area, price: l.price,
    status: l.status, blocked: l.blocked, photo: l.photos[0] ?? "", owner: l.profiles?.name ?? "Unknown", created_at: l.created_at }));
  const roleRows = (roles.data ?? []) as { user_id: string; role: string }[];
  const persons: Person[] = members.map((m) => ({ id: m.id, name: m.name, joined: day(m.created_at),
    roles: roleRows.filter((r) => r.user_id === m.id).map((r) => r.role), homes: all.filter((l) => l.owner_id === m.id).length }));

  const overview = (
    <>
      <div className="adm-sum">
        <a href="#approvals" className={waitingCount ? "due" : ""}><b><CountUp value={waitingCount} /></b>Waiting for approval</a>
        <a href="#reports" className={open.length ? "due" : ""}><b><CountUp value={open.length} /></b>Reported homes</a>
        <a href="#listings"><b><CountUp value={live.length} /></b>Live listings</a>
        <a href="#listings"><b><CountUp value={hidden} /></b>Hidden listings</a>
        <a href="#members"><b><CountUp value={people.count ?? members.length} /></b>Members</a>
      </div>
      <div className="adm-card adm-full">
        <div className="adm-head"><h2>Last 14 days</h2><span className="adm-key"><i />New listings<i />New members</span></div>
        <ul className="adm-trend">
          {trend.map((t, n) => (
            <li key={t.label} tabIndex={0} style={{ "--i": n } as React.CSSProperties} aria-label={`${t.label}: ${plural(t.homes, "listing")}, ${plural(t.people, "member")}`}>
              <span style={{ height: `${(t.homes / top) * 100}%` }} /><span style={{ height: `${(t.people / top) * 100}%` }} />
              <em>{t.label}<br />{plural(t.homes, "listing")}<br />{plural(t.people, "member")}</em>
            </li>
          ))}
        </ul>
        <div className="adm-axis"><span>{trend[0].label}</span><span>{trend[13].label}</span></div>
      </div>
      <div className="adm-two">
        <div className="adm-card">
          <h2>Listings by type</h2>
          {!types.length ? <p className="m">No listings yet.</p> : (
            <ul className="adm-bars">{types.map(([name, n]) => <li key={name}><span>{name}</span><i><b style={{ width: `${(n / types[0][1]) * 100}%` }} /></i><strong>{n}</strong></li>)}</ul>
          )}
        </div>
        <div className="adm-card">
          <h2>Average monthly rent</h2>
          {!rents.length ? <p className="m">Appears when listings are live.</p> : (
            <ul className="adm-bars rent">{rents.map(([city, avg, n]) => <li key={city}><span>{city}<small>{plural(n, "home")}</small></span><i><b style={{ width: `${(avg / dearest) * 100}%` }} /></i><strong>{birr(avg)}</strong></li>)}</ul>
          )}
        </div>
      </div>
    </>
  );

  const approvals = (
    <>
      <div className="adm-head"><h2>Waiting for approval</h2>{pending.length > 0 && <span className="m">Oldest first</span>}</div>
      {!pending.length && <div className="adm-empty"><CircleCheck /> No listings are waiting. New ones will appear here.</div>}
      {pending.map((l) => {
        const facts: [string, string][] = [
          ["Type", l.type], ["Location", `${l.area}, ${l.city}`], ["Size", `${l.size} m²`], ["Bedrooms", String(l.beds)], ["Bathrooms", String(l.baths)],
          ["Owner", l.profiles?.name ?? "Unknown"], ["Sent", day(l.updated_at)],
          ...(l.registry_number ? [["Property reference", l.registry_number] as [string, string]] : []),
          ...fieldsFor(l.type).filter((f) => l.details?.[f.key] != null).map((f) => [f.label, l.details[f.key] === true ? "Yes" : String(l.details[f.key])] as [string, string]),
          ...(l.amenities.length ? [["Amenities", l.amenities.join(", ")] as [string, string]] : []),
        ];
        return (
          <article className="adm-review" key={l.id}>
            <div className="adm-body">
              <div className="adm-media"><Photos photos={l.photos} title={l.title} /></div>
              <div className="adm-info">
                <h3><Link href={`/listings/${l.id}`}>{l.title}</Link></h3>
                <p className="adm-price">{birr(l.price)} <small>a month</small></p>
                <dl className="adm-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                <p className="text">{l.description || "The owner did not write a description."}</p>
                {l.lat != null && l.lng != null && <p><a href={`https://www.openstreetmap.org/?mlat=${l.lat}&mlon=${l.lng}#map=16/${l.lat}/${l.lng}`} target="_blank" rel="noreferrer">Check the location on a map</a></p>}
              </div>
            </div>
            <Decide id={l.id} seen={l.updated_at} />
          </article>
        );
      })}
      {waitingCount > pending.length && <p className="m">Showing 20 of {waitingCount}. More appear as you decide these.</p>}
    </>
  );

  const card = (rows: Report[]) => {
    const h = rows[0].listings!;
    return (
      <article className="adm-report" key={h.id}>
        {h.photos[0] ? <img src={h.photos[0]} alt="" /> : <span className="noimg" />}
        <div>
          <h3><Link href={`/listings/${h.id}`}>{h.title}</Link></h3>
          <p className="m">{h.area}, {birr(h.price)} a month, {plural(rows.length, "report")}</p>
          <State h={h} />
          {rows.map((r) => <blockquote key={r.id}>{r.reason}<small>{r.profiles?.name}, {day(r.created_at)}</small></blockquote>)}
        </div>
        <div className="adm-do">
          <form action={setBlocked}>
            <input type="hidden" name="id" value={h.id} /><input type="hidden" name="value" value={String(!h.blocked)} />
            <Submit className={h.blocked ? "btn alt" : "btn danger"}>{h.blocked ? "Unhide listing" : "Hide listing"}</Submit>
          </form>
          {!h.blocked && (
            <form action={dismissReports}>
              <input type="hidden" name="id" value={h.id} />
              <Submit className="btn alt" confirmText="Delete these reports? This cannot be undone.">Dismiss reports</Submit>
            </form>
          )}
          <Link className="btn alt" href={`/listings/${h.id}`}>View listing</Link>
        </div>
      </article>
    );
  };
  const reports = (
    <>
      <div className="adm-head"><h2>Reports</h2></div>
      {!open.length ? <div className="adm-empty"><CircleCheck /> No reports to review.</div> : open.map(card)}
      {handled.length > 0 && <details><summary>Hidden after reports ({handled.length})</summary>{handled.map(card)}</details>}
    </>
  );

  const history = (reviews.data ?? []) as Review[];
  const activity = (
    <>
      <div className="adm-head"><h2>Recent decisions</h2></div>
      {!history.length ? <div className="adm-empty">Approvals and rejections will be listed here.</div> : (
        <ol className="adm-log">
          {history.map((r) => (
            <li key={r.id} className={r.decision}>
              <b>{r.decision === "approved" ? "Approved" : "Rejected"}</b> <Link href={`/listings/${r.listing_id}`}>{r.listings?.title ?? "a listing"}</Link>
              {r.reason && <p>{r.reason}</p>}
              <span className="m">{r.profiles?.name ?? "Administrator"}, {day(r.created_at)}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );

  return (
    <div className="adm-page">
      <header className="adm-hero">
        <div>
          <h1>Admin centre</h1>
          <p>{waitingCount + open.length === 0 ? "Nothing needs your decision right now." : `To decide: ${plural(waitingCount, "new listing")} and ${plural(open.length, "reported home")}.`}</p>
        </div>
        <span className="adm-who"><span className="avatar" aria-hidden="true">{me.data.name.slice(0, 1).toUpperCase()}</span>{me.data.name}</span>
      </header>
      {(error || failed) && <p className="box error" role="alert">{error ?? "Some information could not load. Refresh the page."}</p>}
      <div className="adm">
        <Tabs
          tabs={[
            { id: "overview", label: "Overview", icon: <LayoutDashboard />, content: overview },
            { id: "approvals", label: "Approvals", icon: <CircleCheck />, badge: waitingCount, content: approvals },
            { id: "reports", label: "Reports", icon: <Flag />, badge: open.length, content: reports },
            { id: "listings", label: "Listings", icon: <List />, content: <Listings homes={homes} /> },
            { id: "members", label: "Members", icon: <Users />, content: <Members people={persons} total={people.count ?? members.length} /> },
            { id: "history", label: "History", icon: <History />, content: activity },
          ]}
          extra={<div className="adm-links"><Link href="/admin/locations"><MapPin /> Locations</Link><Link href="/dashboard"><Building2 /> My dashboard</Link></div>}
        />
      </div>
    </div>
  );
}
