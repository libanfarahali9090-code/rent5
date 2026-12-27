import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { dismissReports, setBlocked } from "@/app/actions";
import PageHead from "@/components/PageHead";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";
import { State } from "@/lib/status";
import { money } from "@/lib/types";

export const metadata = { title: "Listing reports" };

type Home = { id: number; title: string; area: string; price: number; photos: string[]; blocked: boolean; status: string };
type Report = { id: number; listing_id: number; reason: string; created_at: string; listings: Home | null; profiles: { name: string } | null };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { db } = await requireAdmin();
  const { error } = await searchParams;
  const found = await db.from("reports").select("*, listings!reports_listing_id_fkey(id,title,area,price,photos,blocked,status), profiles!reports_user_id_fkey(name)")
    .order("created_at", { ascending: false }).limit(200);
  // One card per reported home, newest report first
  const grouped = new Map<number, Report[]>();
  for (const r of (found.data ?? []) as Report[]) grouped.set(r.listing_id, [...(grouped.get(r.listing_id) ?? []), r]);
  const open = [...grouped.values()].filter((g) => !g[0].listings?.blocked);
  const handled = [...grouped.values()].filter((g) => g[0].listings?.blocked);

  const card = (group: Report[]) => {
    const h = group[0].listings;
    if (!h) return null;
    return (
      <article className="box report" key={h.id}>
        {h.photos[0] ? <img src={h.photos[0]} alt="" /> : <span className="noimg" />}
        <div>
          <h3><Link href={`/listings/${h.id}`}>{h.title}</Link></h3>
          <p className="m">{h.area} · {money(h.price)}/month · <State h={h} /> · {group.length} report{group.length > 1 ? "s" : ""}</p>
          {group.map((r) => <blockquote key={r.id}>{r.reason}<small>{r.profiles?.name} · {day(r.created_at)}</small></blockquote>)}
        </div>
        <div className="do">
          <form action={setBlocked}>
            <input type="hidden" name="id" value={h.id} /><input type="hidden" name="value" value={String(!h.blocked)} />
            <Submit className={h.blocked ? "btn alt" : "btn danger"}>{h.blocked ? "Unhide" : "Hide"}</Submit>
          </form>
          <Link className="btn alt" href={`/listings/${h.id}`}>View</Link>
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
  return (
    <>
      <PageHead title="Listing reports" group="Trust & safety" note={`${open.length} to review.`} />
      {(error || found.error) && <p className="box error" role="alert">{error ?? "The reports could not be loaded."}</p>}
      {!found.error && open.length === 0 && <div className="box empty"><CircleCheck /> Nothing to review.</div>}
      {open.map(card)}
      {handled.length > 0 && <details><summary>Hidden after reports ({handled.length})</summary>{handled.map(card)}</details>}
    </>
  );
}
