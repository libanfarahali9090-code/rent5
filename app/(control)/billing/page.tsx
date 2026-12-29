import Link from "next/link";
import Submit from "@/components/Submit";
import { day } from "@/lib/admin";
import { confirm, paymentsReady } from "@/lib/chapa";
import { settings } from "@/lib/settings";
import { requireUser } from "@/lib/supabase-server";
import { money } from "@/lib/types";
import { pay } from "./actions";

export const metadata = { title: "Payments" };

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { db, user } = await requireUser();
  const { ref } = await searchParams;
  // Back from Chapa: check straight away, in case its own notice has not arrived yet
  let paid = false;
  if (ref && (await db.from("payments").select("id").eq("tx_ref", ref).eq("user_id", user.id).maybeSingle()).data) {
    paid = await confirm(ref, false).catch(() => false);
  }
  const site = await settings();
  const [homes, picks, plan, history] = await Promise.all([
    db.from("listings").select("id,title").eq("owner_id", user.id).eq("published", true).eq("blocked", false).order("created_at", { ascending: false }),
    db.from("featured").select("*"),
    db.from("plans").select("until").eq("user_id", user.id).maybeSingle(),
    db.from("payments").select("id,kind,amount,status,created_at").eq("user_id", user.id).order("id", { ascending: false }).limit(20),
  ]);
  const featurePrice = Number(site.featured_price) || 0, planPrice = Number(site.plan_price) || 0;
  const on = paymentsReady() && !history.error && (featurePrice > 0 || planPrice > 0);
  const until = plan.data?.until && new Date(plan.data.until) > new Date() ? plan.data.until : null;
  const featuredUntil = (id: number) => (picks.data ?? []).find((p) => p.listing_id === id && (!p.expires_at || new Date(p.expires_at) > new Date()));
  return (
    <div className="places">
      <h1>Payments</h1>
      {ref && <p className="box" role="status">{paid ? "Payment received. Thank you." : "We have not received confirmation yet. Refresh this page in a minute. Do not pay again if money has left your account."}</p>}
      {!on && <p className="box">There is nothing to pay for at the moment.</p>}
      {on && planPrice > 0 && (
        <section className="box stack">
          <h2>Listing plan</h2>
          <p>{until ? `Your plan runs until ${day(until)}.` : "You need a plan to add new listings. Listings you already have stay online."}</p>
          <form action={pay}><input type="hidden" name="kind" value="plan" /><Submit>{`Pay ${money(planPrice)} for 30 days`}</Submit></form>
        </section>
      )}
      {on && featurePrice > 0 && (
        <section className="box stack">
          <h2>Feature a home</h2>
          <p>A featured home appears first on the home page for 30 days.</p>
          {(homes.data ?? []).length === 0 && <p className="m">You have no live listings yet. <Link href="/listings/new">Add a property</Link></p>}
          {(homes.data ?? []).map((h) => {
            const f = featuredUntil(h.id);
            return (
              <form action={pay} className="row" key={h.id}>
                <input type="hidden" name="kind" value="featured" /><input type="hidden" name="listing" value={h.id} />
                <span><Link href={`/listings/${h.id}`}>{h.title}</Link>{f && <span className="m"><br />{f.expires_at ? `Featured until ${day(f.expires_at)}` : "Featured"}</span>}</span>
                {(!f || f.expires_at) && <Submit>{`${f ? "Add 30 days" : "Feature"}: ${money(featurePrice)}`}</Submit>}
              </form>
            );
          })}
        </section>
      )}
      {(history.data ?? []).length > 0 && (
        <section className="box">
          <h2>Your payments</h2>
          <ul className="alist">{(history.data ?? []).map((p) => <li key={p.id}><span>{p.kind === "plan" ? "Listing plan" : "Featured home"}, {money(p.amount)}</span><small>{p.status === "paid" ? "Paid" : "Not completed"}, {day(p.created_at)}</small></li>)}</ul>
        </section>
      )}
      <p className="m">Payments go through Chapa. RentSpace never collects rent or deposits.</p>
    </div>
  );
}
