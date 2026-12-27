import { Building2, CircleCheck, Flag, List, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { dismissReports, reviewListing, setBlocked } from "@/app/actions";
import Submit from "@/components/Submit";
import { fieldsFor } from "@/lib/fields";
import { State } from "@/lib/status";
import type { Listing } from "@/lib/types";
import { requireUser } from "@/lib/supabase-server";
import "./admin.css";

export const metadata = { title: "Admin" };

type Home = { id: number; title: string; area: string; price: number; photos: string[]; blocked: boolean; status: string };
type Report = { id: number; listing_id: number; reason: string; created_at: string; listings: Home | null; profiles: { name: string } | null };
type Row = Home & { profiles: { name: string } | null };
type Member = { id: string; name: string; created_at: string };

const birr = (n: number) => `ETB ${n.toLocaleString("en")}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Toggle({ id, blocked }: { id: number; blocked: boolean }) {
  return (
    <form action={setBlocked}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="value" value={String(!blocked)} />
      <Submit className={blocked ? "btn alt" : "btn danger"}>{blocked ? "Unhide listing" : "Hide listing"}</Submit>
    </form>
  );
}

const Thumb = ({ src }: { src?: string }) => (src ? <img src={src} alt="" /> : <span className="noimg" />);

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; error?: string }> }) {
  const { db, user } = await requireUser();
  const [me, allowed] = await Promise.all([db.from("profiles").select("name").eq("id", user.id).maybeSingle(), db.rpc("is_admin")]);
  if (allowed.data !== true || !me.data) notFound();

  const params = await searchParams;
  const q = String(params.q ?? "").replace(/[^\p{L}\p{N} '-]/gu, "").trim().slice(0, 60);
  const hiddenOnly = params.show === "hidden";

  let find = db.from("listings").select("id,title,area,price,photos,blocked,status, profiles!listings_owner_id_fkey(name)")
    .order("created_at", { ascending: false }).limit(50);
  if (q) find = find.or(`title.ilike.%${q}%,area.ilike.%${q}%`);
  if (hiddenOnly) find = find.eq("blocked", true);

  const count = () => db.from("listings").select("id", { count: "exact", head: true });
  const [waiting, reportRows, homes, live, hidden, users, members, stats] = await Promise.all([
    db.from("listings").select("*, profiles!listings_owner_id_fkey(name)", { count: "exact" }).eq("status", "pending").order("updated_at").limit(20),
    db.from("reports").select("*, listings!reports_listing_id_fkey(id,title,area,price,photos,blocked,status), profiles!reports_user_id_fkey(name)")
      .order("created_at", { ascending: false }).limit(200),
    find,
    count().eq("status", "published").eq("blocked", false),
    count().eq("blocked", true),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("profiles").select("id,name,created_at").order("created_at", { ascending: false }).limit(6),
    db.from("listings").select("type,status,blocked").order("created_at", { ascending: false }).limit(1000),
  ]);

  // One card per reported home, newest report first
  const grouped = new Map<number, Report[]>();
  for (const r of (reportRows.data ?? []) as Report[]) grouped.set(r.listing_id, [...(grouped.get(r.listing_id) ?? []), r]);
  const open = [...grouped.values()].filter((g) => !g[0].listings?.blocked);
  const handled = [...grouped.values()].filter((g) => g[0].listings?.blocked);

  const card = (group: Report[]) => {
    const h = group[0].listings;
    if (!h) return null;
    return (
      <article className="adm-report" key={h.id}>
        <Thumb src={h.photos[0]} />
        <div>
          <h3><Link href={`/listings/${h.id}`}>{h.title}</Link></h3>
          <p className="m">{h.area}, {birr(h.price)} a month, {plural(group.length, "report")}</p>
          <State h={h} />
          {group.map((r) => (
            <blockquote key={r.id}>{r.reason}<small>{r.profiles?.name}, {day(r.created_at)}</small></blockquote>
          ))}
        </div>
        <div className="adm-do">
          <Toggle id={h.id} blocked={h.blocked} />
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

  const list = (homes.data ?? []) as unknown as Row[];
  const pending = (waiting.data ?? []) as (Listing & { profiles: { name: string } | null })[];
  const waitingCount = waiting.count ?? 0;

  const sample = (stats.data ?? []) as { type: string; status: string; blocked: boolean }[];
  const mix = [
    ["Live", "live", sample.filter((l) => l.status === "published" && !l.blocked).length],
    ["Not live", "draft", sample.filter((l) => l.status !== "published" && !l.blocked).length],
    ["Hidden", "off", sample.filter((l) => l.blocked).length],
  ] as const;
  const types = [...sample.reduce((m, l) => m.set(l.type, (m.get(l.type) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

  const lead = waitingCount + open.length === 0
    ? "Nothing needs your decision right now."
    : `To decide: ${plural(waitingCount, "new listing")} and ${plural(open.length, "reported home")}.`;

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-who">
          <span className="avatar" aria-hidden="true">{me.data.name.slice(0, 1).toUpperCase()}</span>
          <span><b>{me.data.name}</b><small>Administrator</small></span>
        </div>
        <nav aria-label="Admin">
          <a href="#approvals"><CircleCheck /> Approvals {waitingCount > 0 && <b>{waitingCount}</b>}</a>
          <a href="#reports"><Flag /> Reports {open.length > 0 && <b>{open.length}</b>}</a>
          <a href="#all"><List /> All listings</a>
          <a href="#members"><Users /> Members</a>
          <Link href="/admin/locations"><MapPin /> Locations</Link>
          <Link href="/dashboard"><Building2 /> My dashboard</Link>
        </nav>
      </aside>

      <div className="adm-main">
        <h1>Admin centre</h1>
        <p className="adm-lead">{lead}</p>
        {params.error && <p className="box error" role="alert">{params.error}</p>}
        <div className="adm-sum">
          <a href="#approvals" className={waitingCount ? "due" : ""}><b>{waitingCount}</b>Waiting for approval</a>
          <a href="#reports" className={open.length ? "due" : ""}><b>{open.length}</b>Reported homes</a>
          <a href="#all"><b>{live.count ?? 0}</b>Live listings</a>
          <Link href="/admin?show=hidden#all"><b>{hidden.count ?? 0}</b>Hidden listings</Link>
        </div>

        <section id="approvals">
          <div className="adm-head">
            <h2>Waiting for approval</h2>
            {pending.length > 0 && <span className="m">Oldest first</span>}
          </div>
          {pending.length === 0 && <div className="adm-empty">No listings are waiting. New ones will appear here.</div>}
          {pending.map((l) => {
            const facts: [string, string][] = [
              ["Type", l.type],
              ["Location", `${l.area}, ${l.city}`],
              ["Size", `${l.size} m²`],
              ["Bedrooms", String(l.beds)],
              ["Bathrooms", String(l.baths)],
              ["Owner", l.profiles?.name ?? "Unknown"],
              ...(l.registry_number ? [["Property reference", l.registry_number] as [string, string]] : []),
              ...fieldsFor(l.type).filter((f) => l.details?.[f.key] != null)
                .map((f) => [f.label, l.details[f.key] === true ? "Yes" : String(l.details[f.key])] as [string, string]),
              ...(l.amenities.length ? [["Amenities", l.amenities.join(", ")] as [string, string]] : []),
            ];
            return (
              <article className="adm-review" key={l.id}>
                <div className="adm-body">
                  <div className="adm-media">
                    {l.photos[0]
                      ? <a href={l.photos[0]} target="_blank" rel="noreferrer"><img className="adm-cover" src={l.photos[0]} alt={`Cover photo of ${l.title}`} /></a>
                      : <span className="adm-cover" />}
                    {l.photos.length > 1 && (
                      <div className="adm-thumbs">
                        {l.photos.slice(1).map((u, n) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`Photo ${n + 2}`} /></a>)}
                      </div>
                    )}
                  </div>
                  <div className="adm-info">
                    <h3><Link href={`/listings/${l.id}`}>{l.title}</Link></h3>
                    <p className="adm-price">{birr(l.price)} <small>a month</small></p>
                    <dl className="adm-facts">
                      {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                    </dl>
                    <p className="text">{l.description || "The owner did not write a description."}</p>
                    {l.lat != null && l.lng != null && (
                      <p><a href={`https://www.openstreetmap.org/?mlat=${l.lat}&mlon=${l.lng}#map=16/${l.lat}/${l.lng}`} target="_blank" rel="noreferrer">Check the location on a map</a></p>
                    )}
                  </div>
                </div>
                {/* Reject comes first so pressing Enter in the reason box can never approve */}
                <form action={reviewListing} className="adm-decide">
                  <input type="hidden" name="id" value={l.id} /><input type="hidden" name="seen" value={l.updated_at} />
                  <input name="reason" maxLength={500} placeholder="Reason for rejecting (the owner sees this)" aria-label="Reason for rejecting" />
                  <button className="btn reject" name="decision" value="reject">Reject listing</button>
                  <button className="btn approve-btn" name="decision" value="approve">Approve listing</button>
                </form>
              </article>
            );
          })}
          {waitingCount > pending.length && <p className="m">Showing 20 of {waitingCount}. More appear as you decide these.</p>}
        </section>

        <section id="reports">
          <div className="adm-head"><h2>Reports</h2></div>
          {open.length === 0 ? <div className="adm-empty">No reports to review.</div> : open.map(card)}
          {handled.length > 0 && <details><summary>Hidden after reports ({handled.length})</summary>{handled.map(card)}</details>}
        </section>

        <section id="all">
          <div className="adm-head">
            <h2>All listings</h2>
            <form className="adm-find" action="/admin#all">
              <input name="q" defaultValue={q} placeholder="Title or area" aria-label="Search listings" />
              <select name="show" defaultValue={hiddenOnly ? "hidden" : ""} aria-label="Which listings">
                <option value="">All listings</option><option value="hidden">Hidden only</option>
              </select>
              <button className="btn">Search listings</button>
            </form>
          </div>
          {list.length === 0 ? <div className="adm-empty">No listings match. Try another title or area.</div> : (
            <div className="adm-table">
              <div className="adm-row head" aria-hidden="true"><span>Listing</span><span>Rent a month</span><span>Status</span><span /></div>
              {list.map((h) => (
                <div className="adm-row" key={h.id}>
                  <div className="adm-home">
                    <Thumb src={h.photos[0]} />
                    <div>
                      <Link href={`/listings/${h.id}`}>{h.title}</Link>
                      <span className="m">{h.area}, {h.profiles?.name}</span>
                    </div>
                  </div>
                  <span className="adm-num">{birr(h.price)}</span>
                  <span><State h={h} /></span>
                  <Toggle id={h.id} blocked={h.blocked} />
                </div>
              ))}
            </div>
          )}
          {list.length === 50 && <p className="m">Showing the newest 50. Search to find older ones.</p>}
        </section>

        <div className="adm-two">
          <section>
            <h2>Listings by status and type</h2>
            <div className="adm-panel">
              {sample.length === 0 ? <p className="m">No listings yet.</p> : (
                <>
                  <div className="adm-bar" aria-hidden="true">{mix.map(([label, c, n]) => n > 0 && <span key={label} className={c} style={{ flexGrow: n }} />)}</div>
                  <ul className="legend">{mix.map(([label, c, n]) => <li key={label}><span className={c} />{label}<b>{n}</b></li>)}</ul>
                  <ul className="adm-types">
                    {types.map(([type, n]) => (
                      <li key={type}><span>{type}</span><span className="track"><span style={{ width: `${(n / types[0][1]) * 100}%` }} /></span><b>{n}</b></li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </section>
          <section id="members">
            <h2>Newest members</h2>
            <div className="adm-panel">
              <p className="m">{plural(users.count ?? 0, "member")} in total</p>
              <ul className="adm-members">
                {((members.data ?? []) as Member[]).map((p) => (
                  <li key={p.id}>
                    <span className="avatar" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
                    <div>{p.name}<span className="m">Joined {day(p.created_at)}</span></div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
