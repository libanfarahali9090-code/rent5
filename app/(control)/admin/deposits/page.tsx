import { settleDispute } from "@/app/actions-money";
import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";
import { DEPOSIT_COLUMNS, DEPOSIT_STATUS, type Deposit } from "@/lib/deposits";
import { money } from "@/lib/types";

export const metadata = { title: "Deposits & refunds" };

export default async function Page() {
  const { db } = await requireAdmin();
  const [found, open] = await Promise.all([
    db.from("deposits").select(DEPOSIT_COLUMNS).order("created_at", { ascending: false }).limit(200),
    db.from("deposits").select(DEPOSIT_COLUMNS).eq("status", "disputed").order("updated_at").limit(100),
  ]);
  const rows = (found.data ?? []) as unknown as Deposit[];
  const disputes = (open.data ?? []) as unknown as Deposit[];
  return (
    <>
      <PageHead title="Deposits & refunds" group="Finance" note="Landlords keep the money. You see the records and decide disputes." />
      {found.error ? <SetupNotice file="0008_deposits_agents_promos.sql" /> : (
        <>
          {disputes.map((r) => (
            <form className="box aform" action={settleDispute} key={r.id}>
              <b>Dispute: {r.home}</b>
              <span>{r.landlord?.name} (landlord) and {r.tenant?.name} (tenant). Deposit {money(r.amount)}{r.returned !== null && `, returned ${money(r.returned)}`}.</span>
              {r.deduction && <span>Landlord: {r.deduction}</span>}
              <span>Tenant: {r.dispute}</span>
              <input type="hidden" name="id" value={r.id} />
              <label>Your decision<textarea name="verdict" minLength={3} maxLength={500} required /><small>Both people will see this.</small></label>
              <Submit>Send decision</Submit>
            </form>
          ))}
          <div className="box atable">
            <table>
              <thead><tr><th>Date</th><th>Home</th><th>Landlord</th><th>Tenant</th><th>Deposit</th><th>Returned</th><th>Status</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.id}><td>{day(r.created_at)}</td><td>{r.home}</td><td>{r.landlord?.name}</td><td>{r.tenant?.name}</td><td>{money(r.amount)}</td><td>{r.returned === null ? "-" : money(r.returned)}</td><td><span className={r.status === "disputed" ? "pill bad" : "pill"}>{DEPOSIT_STATUS[r.status]}</span></td></tr>)}</tbody>
            </table>
            {rows.length === 0 && <p className="empty">No deposits recorded yet.</p>}
          </div>
        </>
      )}
    </>
  );
}
