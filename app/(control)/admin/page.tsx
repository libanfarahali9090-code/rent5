import { AlertTriangle, CircleCheck } from "lucide-react";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import { day, requireAdmin } from "@/lib/admin";
import { contactEmail, settings } from "@/lib/settings";
import { State } from "@/lib/status";
import { CITIES, TYPES } from "@/lib/types";

export const metadata = { title: "Admin overview" };

type Row = { id: number; title: string; type: string; city: string; status: string; blocked: boolean; created_at: string };
type Member = { id: string; name: string; created_at: string };

function Bars({ title, data }: { title: string; data: [string, number][] }) {
  const max = Math.max(1, ...data.map(([, n]) => n));
  return (
    <section className="box">
      <h2>{title}</h2>
      {data.length === 0 ? <p className="m">No data yet.</p> : (
        <ul className="bars">{data.map(([k, n]) => <li key={k}><span>{k}</span><span className="track"><span style={{ width: `${(n / max) * 100}%` }} /></span><b>{n}</b></li>)}</ul>
      )}
    </section>
  );
}

export default async function Page() {
  const { db } = await requireAdmin();
  const site = await settings();
  const listings = () => db.from("listings").select("id", { count: "exact", head: true });
  const role = (r: string) => db.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", r);
  const since = new Date(); since.setUTCDate(1); since.setUTCHours(0, 0, 0, 0); since.setUTCMonth(since.getUTCMonth() - 5);
  const [users, landlords, tenants, agencies, live, waiting, hidden, rows, members, joined] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }),
    role("landlord"), role("tenant"), role("agency"),
    listings().eq("status", "published").eq("blocked", false),
    listings().eq("status", "pending"),
    listings().eq("blocked", true),
    db.from("listings").select("id,title,type,city,status,blocked,created_at").order("created_at", { ascending: false }).limit(1000),
    db.from("profiles").select("id,name,created_at").order("created_at", { ascending: false }).limit(5),
    db.from("profiles").select("created_at").gte("created_at", since.toISOString()).limit(1000),
  ]);
  const failed = [users, landlords, tenants, agencies, live, waiting, hidden, rows, members, joined].some((r) => r.error);
  const all = (rows.data ?? []) as Row[];
  const by = (key: "type" | "city", order: readonly string[]) =>
    order.map((k) => [k, all.filter((l) => l[key] === k).length] as [string, number]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(since); d.setUTCMonth(d.getUTCMonth() + i); return d; });
  const monthly = (dates: { created_at: string }[]): [string, number][] => months.map((d) =>
    [d.toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }), dates.filter((x) => x.created_at.slice(0, 7) === d.toISOString().slice(0, 7)).length]);
  const stats: [string, number | null, string][] = [
    ["Total users", users.count, "/admin/users"],
    ["Landlords", landlords.count, "/admin/users?role=landlord"],
    ["Tenants", tenants.count, "/admin/users?role=tenant"],
    ["Agencies", agencies.count, "/admin/users?role=agency"],
    ["Published properties", live.count, "/admin/properties?status=published"],
    ["Pending approvals", waiting.count, "/admin/approvals"],
    ["Hidden by admin", hidden.count, "/admin/properties?status=hidden"],
  ];
  const pending = all.filter((l) => l.status === "pending").slice(0, 5);

  return (
    <>
      <PageHead title="Overview" note="Live figures from your database.">
        <Link className="btn" href="/admin/approvals">Review listings</Link>
      </PageHead>
      {failed && <p className="box error" role="alert">Some figures could not be loaded.</p>}
      <div className="astats">
        {stats.map(([label, n, href]) => <Link key={label} className="box" href={href}><span>{label}</span><b>{n ?? "–"}</b></Link>)}
      </div>

      <section className="box">
        <h2>Operational alerts</h2>
        <ul className="alist">
          {!!waiting.count && <li><AlertTriangle /> <Link href="/admin/approvals">{waiting.count} listing{waiting.count > 1 ? "s" : ""} waiting for approval</Link></li>}
          {!waiting.count && <li><CircleCheck /> <span>No listings waiting for approval</span></li>}
          {!contactEmail(site) && <li><AlertTriangle /> <Link href="/admin/website">No public contact email is set</Link></li>}
        </ul>
      </section>

      <div className="agrid">
        <Bars title="Listings by category" data={by("type", TYPES)} />
        <Bars title="Listings by city" data={by("city", CITIES.map((c) => c.name))} />
        <Bars title="New registrations" data={monthly((joined.data ?? []) as { created_at: string }[])} />
        <Bars title="New listings" data={monthly(all)} />
        <section className="box">
          <h2>Pending approvals</h2>
          {pending.length === 0 && <p className="m">Nothing waiting.</p>}
          <ul className="alist">{pending.map((l) => <li key={l.id}><Link href={`/listings/${l.id}`}>{l.title}</Link><State h={l} /></li>)}</ul>
        </section>
        <section className="box">
          <h2>Recent registrations</h2>
          <ul className="alist">{((members.data ?? []) as Member[]).map((p) => <li key={p.id}><span>{p.name}</span><small>{day(p.created_at)}</small></li>)}</ul>
        </section>
      </div>

      <section className="box">
        <h2>Money and bookings</h2>
        <p className="m">Online booking and payments are not switched on, so there are no bookings, rental value, commission, payouts, refunds or transactions to report.</p>
      </section>
    </>
  );
}
