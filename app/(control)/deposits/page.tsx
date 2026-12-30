import Once from "@/components/Once";
import { answerDeposit, recordDeposit, returnDeposit } from "@/app/actions-money";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { day } from "@/lib/admin";
import { DEPOSIT_COLUMNS, DEPOSIT_STATUS, type Deposit } from "@/lib/deposits";
import { requireUser } from "@/lib/supabase-server";
import { money } from "@/lib/types";

export const metadata = { title: "Deposits" };
type Msg = { listing_id: number; renter_id: string; sender_id: string; listings: { title: string; owner_id: string } | null; profiles: { name: string } | null };

export default async function Page() {
  const { db, user } = await requireUser();
  const [found, messages] = await Promise.all([
    db.from("deposits").select(DEPOSIT_COLUMNS).or(`landlord_id.eq.${user.id},tenant_id.eq.${user.id}`).order("created_at", { ascending: false }).limit(100),
    db.from("messages").select("listing_id,renter_id,sender_id, listings!messages_listing_id_fkey(title,owner_id), profiles!messages_renter_id_fkey(name)").order("created_at", { ascending: false }).limit(500),
  ]);
  const rows = (found.data ?? []) as unknown as Deposit[];
  // Tenants who wrote to me about one of my homes
  const people = new Map(((messages.data ?? []) as unknown as Msg[])
    .filter((m) => m.listings?.owner_id === user.id && m.sender_id === m.renter_id)
    .map((m) => [`${m.listing_id}:${m.renter_id}`, `${m.profiles?.name}, ${m.listings?.title}`]));
  return (
    <>
      <h1>Deposits</h1>
      <p className="m">A record both of you can see. The money passes between tenant and landlord; RentSpace never holds it.</p>
      {found.error ? <SetupNotice file="0008_deposits_agents_promos.sql" /> : (
        <>
          {people.size > 0 && (
            <form action={recordDeposit} className="box stack"><Once />
              <h2>Record a deposit you received</h2>
              <label>Tenant and home<select name="who">{[...people].map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
              <label>Amount (ETB)<input name="amount" inputMode="numeric" pattern="[1-9][0-9]{0,6}" required /></label>
              <Submit>Record deposit</Submit>
            </form>
          )}
          {rows.length === 0 && <p className="box empty">No deposits yet.{people.size === 0 && " You can record one after a tenant messages you about your home."}</p>}
          {rows.map((r) => {
            const mine = r.landlord_id === user.id;
            return (
              <article className="box stack" key={r.id}>
                <h2>{r.home}</h2>
                <p><b>{money(r.amount)}</b> · {DEPOSIT_STATUS[r.status]}<br /><span className="m">{mine ? `Tenant: ${r.tenant?.name}` : `Landlord: ${r.landlord?.name}`} · {day(r.created_at)}</span></p>
                {r.returned !== null && <p className="note">Returned: {money(r.returned)}{r.deduction && `. Kept because: ${r.deduction}`}</p>}
                {r.dispute && <p className="note">Tenant’s complaint: {r.dispute}</p>}
                {r.decision && <p className="note"><b>RentSpace decision:</b> {r.decision}</p>}
                {!mine && (r.status === "waiting" || r.status === "returned") && (
                  <>
                    <form action={answerDeposit}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="agree" value="true" />
                      <Submit>{r.status === "waiting" ? "Yes, I paid this" : "Yes, I agree with this return"}</Submit></form>
                    <details><summary>Something is wrong</summary>
                      <form action={answerDeposit} className="stack"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="agree" value="false" />
                        <label>What is wrong?<textarea name="reason" minLength={3} maxLength={500} required /></label>
                        <Submit className="btn alt">Send to RentSpace</Submit></form>
                    </details>
                  </>
                )}
                {mine && r.status === "held" && (
                  <details><summary>Record the return</summary>
                    <form action={returnDeposit} className="stack"><input type="hidden" name="id" value={r.id} />
                      <label>Amount you returned (ETB)<input name="returned" inputMode="numeric" pattern="[0-9]{1,8}" defaultValue={r.amount} required /></label>
                      <label>If you kept part of it, why?<textarea name="reason" maxLength={500} /></label>
                      <Submit>Record return</Submit></form>
                  </details>
                )}
              </article>
            );
          })}
        </>
      )}
    </>
  );
}
