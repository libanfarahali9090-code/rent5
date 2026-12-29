import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";
import { money } from "@/lib/types";
import { savePrices } from "../manage";

export const metadata = { title: "Payments" };
type Row = { id: number; kind: string; amount: number; status: string; created_at: string; tx_ref: string; profiles: { name: string } | null };

export default async function Page() {
  const { db } = await requireAdmin();
  const [set, found] = await Promise.all([
    db.from("site_settings").select("key,value").in("key", ["featured_price", "plan_price"]),
    db.from("payments").select("id,kind,amount,status,created_at,tx_ref, profiles!payments_user_id_fkey(name)").order("id", { ascending: false }).limit(200),
  ]);
  const s: Record<string, string> = Object.fromEntries((set.data ?? []).map((r) => [r.key, r.value]));
  const rows = (found.data ?? []) as unknown as Row[];
  const total = rows.filter((r) => r.status === "paid").reduce((n, r) => n + r.amount, 0);
  const keys: [string, boolean][] = [["CHAPA_SECRET_KEY", !!process.env.CHAPA_SECRET_KEY], ["SUPABASE_SERVICE_ROLE_KEY", !!process.env.SUPABASE_SERVICE_ROLE_KEY]];
  return (
    <>
      <PageHead title="Payments" group="Finance" note="Set your prices and see who has paid." />
      {keys.some(([, ok]) => !ok) && <p className="box error" role="alert">Payments stay off until these are added in Vercel, under Settings, Environment Variables: {keys.filter(([, ok]) => !ok).map(([k]) => k).join(", ")}. Then redeploy.</p>}
      {found.error ? <SetupNotice file="0007_payments.sql" /> : (
        <>
          <form className="box aform" action={savePrices} key={JSON.stringify(s)}>
            <label>Featured home, price for 30 days (ETB)<input name="featured_price" inputMode="numeric" pattern="[1-9][0-9]{0,6}" defaultValue={s.featured_price} />
              <small>Leave empty to switch this payment off.</small></label>
            <label>Listing plan, price for 30 days (ETB)<input name="plan_price" inputMode="numeric" pattern="[1-9][0-9]{0,6}" defaultValue={s.plan_price} />
              <small>Leave empty to keep listing free. With a price, members need a plan to add new listings.</small></label>
            <Submit>Save prices</Submit>
          </form>
          <div className="astats"><div className="box"><span>Received{rows.length === 200 && " (latest 200)"}</span><b>{money(total)}</b></div></div>
          <div className="box atable">
            <table>
              <thead><tr><th>Date</th><th>Member</th><th>For</th><th>Amount</th><th>Status</th><th>Reference</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.id}><td>{day(r.created_at)}</td><td>{r.profiles?.name ?? "Removed account"}</td><td>{r.kind === "plan" ? "Listing plan" : "Featured home"}</td><td>{money(r.amount)}</td><td><span className={r.status === "paid" ? "pill" : "pill bad"}>{r.status === "paid" ? "Paid" : "Not completed"}</span></td><td><small>{r.tx_ref}</small></td></tr>)}</tbody>
            </table>
            {rows.length === 0 && <p className="empty">No payments yet.</p>}
          </div>
        </>
      )}
      <p className="m">Refunds are made from your Chapa dashboard. Deposits, commissions and payouts are not built: RentSpace does not hold other people&apos;s money.</p>
    </>
  );
}
