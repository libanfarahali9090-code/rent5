import Bars from "@/components/Bars";
import PageHead from "@/components/PageHead";
import { requireAdmin } from "@/lib/admin";
import { CITIES, money, TYPES } from "@/lib/types";

export const metadata = { title: "Analytics & reports" };
type Row = { type: string; city: string; price: number; status: string; blocked: boolean };

export default async function Page() {
  const { db } = await requireAdmin();
  const [rows, reports, chats] = await Promise.all([
    db.from("listings").select("type,city,price,status,blocked").limit(1000),
    db.from("reports").select("id", { count: "exact", head: true }),
    db.rpc("enquiry_stats"),
  ]);
  const all = (rows.data ?? []) as Row[];
  const live = all.filter((l) => l.status === "published" && !l.blocked);
  const talks = (chats.data ?? []) as { answered: boolean }[];
  const count = (list: Row[], key: "type" | "city" | "status", order: readonly string[]) =>
    order.map((k) => [k, list.filter((l) => l[key] === k).length] as [string, number]).filter(([, n]) => n > 0);
  const rent = CITIES.map((c) => {
    const here = live.filter((l) => l.city === c.name);
    return [c.name, here.length, here.length ? Math.round(here.reduce((n, l) => n + l.price, 0) / here.length) : 0] as const;
  }).filter(([, n]) => n > 0);
  return (
    <>
      <PageHead title="Analytics & reports" group="Overview" note="Worked out from your real data.">
        <a className="btn" href="/admin/properties/export">Download listings (CSV)</a>
      </PageHead>
      {rows.error && <p className="box error" role="alert">The figures could not be loaded.</p>}
      <div className="astats">
        {([["Listings", all.length], ["Live now", live.length], ["Conversations", talks.length],
          ["Answered by landlord", talks.length ? `${Math.round((talks.filter((t) => t.answered).length / talks.length) * 100)}%` : "–"],
          ["Open reports", reports.count ?? 0]] as const).map(([k, v]) => <div className="box" key={k}><span>{k}</span><b>{v}</b></div>)}
      </div>
      <div className="agrid">
        <Bars title="Listings by status" data={count(all, "status", ["draft", "pending", "published", "rejected", "paused", "unavailable", "archived"])} />
        <Bars title="Live listings by category" data={count(live, "type", TYPES)} />
        <Bars title="Live listings by city" data={count(live, "city", CITIES.map((c) => c.name))} />
        <section className="box">
          <h2>Average monthly rent asked</h2>
          {rent.length === 0 && <p className="m">No live listings yet.</p>}
          <ul className="alist">{rent.map(([city, n, avg]) => <li key={city}><span>{city} ({n})</span><b>{money(avg)}</b></li>)}</ul>
        </section>
      </div>
    </>
  );
}
