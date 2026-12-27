import { Building2, CircleCheck, EyeOff, Flag, LayoutDashboard, List, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { dismissReports, setBlocked } from "@/app/actions";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "Admin" };

type Home = { id: number; title: string; area: string; price: number; photos: string[]; blocked: boolean; published: boolean };
type Report = { id: number; listing_id: number; reason: string; created_at: string; listings: Home | null; profiles: { name: string } | null };
type Row = Home & { profiles: { name: string } | null };
type Member = { id: string; name: string; created_at: string };

const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Toggle({ id, blocked }: { id: number; blocked: boolean }) {
  return (
    <form action={setBlocked}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="value" value={String(!blocked)} />
      <Submit className={blocked ? "btn alt" : "btn danger"}>{blocked ? "Unhide" : "Hide"}</Submit>
    </form>
  );
}

const Thumb = ({ src }: { src?: string }) => (src ? <img src={src} alt="" /> : <span className="noimg" />);

const State = ({ h }: { h: Home }) =>
  h.blocked ? <span className="status hidden">Hidden</span>
  : h.published ? <span className="status approved">Live</span>
  : <span className="status declined">Draft</span>;

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const { db, user } = await requireUser();
  const [me, allowed] = await Promise.all([db.from("profiles").select("name").eq("id", user.id).maybeSingle(), db.rpc("is_admin")]);
  if (allowed.data !== true || !me.data) notFound();

  const params = await searchParams;
  const q = String(params.q ?? "").replace(/[^\p{L}\p{N} '-]/gu, "").trim().slice(0, 60);
  const hiddenOnly = params.show === "hidden";

  let find = db.from("listings").select("id,title,area,price,photos,blocked,published, profiles!listings_owner_id_fkey(name)")
    .order("created_at", { ascending: false }).limit(50);
  if (q) find = find.or(`title.ilike.%${q}%,area.ilike.%${q}%`);
  if (hiddenOnly) find = find.eq("blocked", true);

  const count = () => db.from("listings").select("id", { count: "exact", head: true });
  const [reportRows, homes, total, hidden, users, members, stats] = await Promise.all([
    db.from("reports").select("*, listings!reports_listing_id_fkey(id,title,area,price,photos,blocked,published), profiles!reports_user_id_fkey(name)")
      .order("created_at", { ascending: false }).limit(200),
    find,
    count(),
    count().eq("blocked", true),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("profiles").select("id,name,created_at").order("created_at", { ascending: false }).limit(6),
    db.from("listings").select("type,published,blocked").order("created_at", { ascending: false }).limit(1000),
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
      <article className="box report" key={h.id}>
        <Thumb src={h.photos[0]} />
        <div>
          <h3><Link href={`/listings/${h.id}`}>{h.title}</Link></h3>
          <p className="m"><MapPin /> {h.area} · ETB {h.price.toLocaleString("en")}/month · <State h={h} /> · {group.length} report{group.length > 1 ? "s" : ""}</p>
          {group.map((r) => (
            <blockquote key={r.id}>{r.reason}<small>{r.profiles?.name} · {day(r.created_at)}</small></blockquote>
          ))}
        </div>
        <div className="do"><Toggle id={h.id} blocked={h.blocked} /><Link className="btn alt" href={`/listings/${h.id}`}>View</Link>
          {!h.blocked && (
            <form action={dismissReports}>
              <input type="hidden" name="id" value={h.id} />
              <Submit className="btn alt" confirmText="Delete these reports? This cannot be undone.">Dismiss</Submit>
            </form>
          )}
        </div>
      </article>
    );
  };

  const list = (homes.data ?? []) as unknown as Row[];

  const sample = (stats.data ?? []) as { type: string; published: boolean; blocked: boolean }[];
  const mix = [
    ["Live", "live", sample.filter((l) => l.published && !l.blocked).length],
    ["Draft", "draft", sample.filter((l) => !l.published && !l.blocked).length],
    ["Hidden", "off", sample.filter((l) => l.blocked).length],
  ] as const;
  const types = [...sample.reduce((m, l) => m.set(l.type, (m.get(l.type) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

  return (
    <div className="dash">
      <aside className="side">
        <div className="who">
          <span className="avatar" aria-hidden="true">{me.data.name.slice(0, 1).toUpperCase()}</span>
          <span><b>{me.data.name}</b><br /><small>Administrator</small></span>
        </div>
        <nav aria-label="Admin">
          <a href="#overview" className="on"><LayoutDashboard /> Overview</a>
          <a href="#reports"><Flag /> Reports</a>
          <a href="#all"><List /> All listings</a>
          <a href="#members"><Users /> Members</a>
          <Link href="/dashboard"><Building2 /> My dashboard</Link>
        </nav>
      </aside>

      <div className="content">
        <section className="banner" id="overview">
          <div>
            <h1>Admin centre</h1>
            <p>Review reports and keep listings safe.</p>
          </div>
          <a href="#reports" className="pill">
            {open.length === 0 ? <><CircleCheck /> All clear</> : <><Flag /> {open.length} to review</>}
          </a>
        </section>

        <div className="kpis">
          <a className="box kpi amber" href="#reports"><i><Flag /></i><b>{open.length}</b>Homes to review</a>
          <a className="box kpi teal" href="#all"><i><Building2 /></i><b>{total.count ?? 0}</b>Listings</a>
          <Link className="box kpi red" href="/admin?show=hidden#all"><i><EyeOff /></i><b>{hidden.count ?? 0}</b>Hidden</Link>
          <a className="box kpi blue" href="#members"><i><Users /></i><b>{users.count ?? 0}</b>Members</a>
        </div>

        {sample.length > 0 && (
          <div className="charts">
            <section className="box">
              <h2>Listing status</h2>
              <div className="stack-bar" aria-hidden="true">{mix.map(([label, c, n]) => n > 0 && <span key={label} className={c} style={{ flexGrow: n }} />)}</div>
              <ul className="legend">{mix.map(([label, c, n]) => <li key={label}><span className={c} />{label}<b>{n}</b></li>)}</ul>
            </section>
            <section className="box">
              <h2>Homes by type</h2>
              <ul className="bars">
                {types.map(([type, n]) => (
                  <li key={type}><span>{type}</span><span className="track"><span style={{ width: `${(n / types[0][1]) * 100}%` }} /></span><b>{n}</b></li>
                ))}
              </ul>
            </section>
          </div>
        )}

        <h2 id="reports">Reports to review</h2>
        {open.length === 0 ? <div className="box"><CircleCheck /> Nothing to review.</div> : open.map(card)}
        {handled.length > 0 && <details><summary>Hidden after reports ({handled.length})</summary>{handled.map(card)}</details>}

        <h2 id="all">All listings</h2>
        <form className="box find" action="/admin#all">
          <input name="q" defaultValue={q} placeholder="Search title or area" aria-label="Search listings" />
          <select name="show" defaultValue={hiddenOnly ? "hidden" : ""} aria-label="Status">
            <option value="">All</option><option value="hidden">Hidden only</option>
          </select>
          <button className="btn">Search</button>
        </form>
        <div className="box table">
          {list.length === 0 && <p>No listings found.</p>}
          {list.map((h) => (
            <div className="item" key={h.id}>
              <Thumb src={h.photos[0]} />
              <div>
                <Link href={`/listings/${h.id}`}>{h.title}</Link>
                <span className="m">{h.area} · ETB {h.price.toLocaleString("en")} · {h.profiles?.name}</span>
                <State h={h} />
              </div>
              <Toggle id={h.id} blocked={h.blocked} />
            </div>
          ))}
        </div>
        {list.length === 50 && <p className="m">Showing the newest 50. Search to find older ones.</p>}

        <h2 id="members">Newest members</h2>
        <div className="box table">
          {((members.data ?? []) as Member[]).map((p) => (
            <div className="item" key={p.id}>
              <span className="avatar" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
              <div>{p.name}<span className="m">Joined {day(p.created_at)}</span></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
