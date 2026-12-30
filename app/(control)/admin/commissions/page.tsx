import Once from "@/components/Once";
import Link from "next/link";
import { addShare, closeShare } from "@/app/actions-money";
import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";
import { money } from "@/lib/types";

export const metadata = { title: "Agent commissions" };
type Row = { id: number; amount: number; note: string; status: string; reference: string; created_at: string; profiles: { name: string } | null; listings: { title: string } | null };

export default async function Page() {
  const { db } = await requireAdmin();
  const [found, roles, homes] = await Promise.all([
    db.from("agent_shares").select("*, profiles!agent_shares_agent_id_fkey(name), listings!agent_shares_listing_id_fkey(title)").order("id", { ascending: false }).limit(500),
    db.from("user_roles").select("user_id, profiles!user_roles_user_id_fkey(name)").eq("role", "agency"),
    db.from("listings").select("id,title").order("created_at", { ascending: false }).limit(300),
  ]);
  const rows = (found.data ?? []) as unknown as Row[];
  const agents = (roles.data ?? []) as unknown as { user_id: string; profiles: { name: string } | null }[];
  const sum = (status: string) => rows.filter((r) => r.status === status).reduce((n, r) => n + r.amount, 0);
  return (
    <>
      <PageHead title="Agent commissions" group="Finance" note="Record what you owe an agent. Send the money yourself, then mark it paid." />
      {found.error ? <SetupNotice file="0008_deposits_agents_promos.sql" /> : (
        <>
          {agents.length === 0 ? <p className="box empty">No agents yet. Give someone the agency role in <Link href="/admin/users">All users</Link>.</p> : (
            <form className="box aform" action={addShare}><Once />
              <label>Agent<select name="agent">{agents.map((a) => <option key={a.user_id} value={a.user_id}>{a.profiles?.name}</option>)}</select></label>
              <label>Home<select name="listing"><option value="">No particular home</option>{(homes.data ?? []).map((h) => <option key={h.id} value={h.id}>{h.title}</option>)}</select></label>
              <label>Amount (ETB)<input name="amount" inputMode="numeric" pattern="[1-9][0-9]{0,6}" required /></label>
              <label>What is it for?<input name="reason" minLength={3} maxLength={200} required /></label>
              <Submit>Add amount owed</Submit>
            </form>
          )}
          <div className="astats">
            <div className="box"><span>Owed now{rows.length === 500 && " (latest 500)"}</span><b>{money(sum("owed"))}</b></div>
            <div className="box"><span>Paid</span><b>{money(sum("paid"))}</b></div>
          </div>
          <div className="box atable">
            <table>
              <thead><tr><th>Date</th><th>Agent</th><th>For</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.id}><td>{day(r.created_at)}</td><td>{r.profiles?.name}</td><td>{r.note}{r.listings && <><br /><small>{r.listings.title}</small></>}</td><td>{money(r.amount)}</td>
                  <td>{r.status !== "owed" ? <><span className={r.status === "paid" ? "pill" : "pill bad"}>{r.status === "paid" ? "Paid" : "Cancelled"}</span> <small>{r.reference}</small></> : (
                    <>
                      <form action={closeShare} className="ainline"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="paid" value="true" />
                        <input name="proof" placeholder="Transfer reference" aria-label="Transfer reference" minLength={3} maxLength={100} required /><Submit className="btn">Mark paid</Submit></form>
                      <form action={closeShare}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="paid" value="false" />
                        <Submit className="btn alt" confirmText="Cancel this amount?">Cancel</Submit></form>
                    </>
                  )}</td></tr>
              ))}</tbody>
            </table>
            {rows.length === 0 && <p className="empty">Nothing recorded yet.</p>}
          </div>
        </>
      )}
    </>
  );
}
