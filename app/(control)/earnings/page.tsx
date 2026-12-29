import SetupNotice from "@/components/SetupNotice";
import { day } from "@/lib/admin";
import { requireUser } from "@/lib/supabase-server";
import { money } from "@/lib/types";

export const metadata = { title: "My earnings" };
type Row = { id: number; amount: number; note: string; status: string; reference: string; created_at: string };

export default async function Page() {
  const { db, user } = await requireUser();
  const found = await db.from("agent_shares").select("*").eq("agent_id", user.id).order("id", { ascending: false }).limit(200);
  const rows = (found.data ?? []) as Row[];
  return (
    <>
      <h1>My earnings</h1>
      {found.error ? <SetupNotice file="0008_deposits_agents_promos.sql" /> : (
        <>
          <p className="box">Owed to you: <b>{money(rows.filter((r) => r.status === "owed").reduce((n, r) => n + r.amount, 0))}</b></p>
          {rows.length === 0 && <p className="box empty">Nothing yet. Amounts appear here when RentSpace records them.</p>}
          {rows.map((r) => (
            <article className="box" key={r.id}>
              <b>{money(r.amount)}</b> · {r.status === "owed" ? "Not paid yet" : r.status === "paid" ? `Paid, reference ${r.reference}` : "Cancelled"}
              <br />{r.note}<br /><small className="m">{day(r.created_at)}</small>
            </article>
          ))}
        </>
      )}
    </>
  );
}
