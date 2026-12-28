import { reviewVerification } from "@/app/actions-admin";
import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Identity verification" };
type Row = { id: number; path: string; status: string; note: string; created_at: string; profiles: { name: string } | null };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("verifications").select("*, profiles!verifications_user_id_fkey(name)").order("created_at", { ascending: false }).limit(200);
  const rows = (found.data ?? []) as Row[];
  const waiting = rows.filter((r) => r.status === "pending");
  // Links to the private documents stop working after five minutes
  const links = await Promise.all(waiting.map(async (r) => (await db.storage.from("ids").createSignedUrl(r.path, 300)).data?.signedUrl));
  return (
    <>
      <PageHead title="Identity verification" group="Trust & safety" note={`${waiting.length} waiting. Documents are private and are deleted after your decision.`} />
      <Setup show={found.error} />
      {!found.error && waiting.length === 0 && <div className="box empty">Nothing to review.</div>}
      {waiting.map((r, i) => (
        <article className="box stack" key={r.id}>
          <h2>{r.profiles?.name}</h2>
          <p className="m">Sent {day(r.created_at)}</p>
          {links[i] ? <p><a className="btn alt" href={links[i]} target="_blank" rel="noreferrer">Open the document</a></p> : <p className="m">The document could not be opened.</p>}
          <form action={reviewVerification} className="afilters">
            <input type="hidden" name="id" value={r.id} />
            <input name="reason" placeholder="Reason, if rejecting" aria-label="Reason, if rejecting" maxLength={300} />
            <button className="btn" name="decision" value="approve">Approve</button>
            <button className="btn alt" name="decision" value="reject">Reject</button>
          </form>
        </article>
      ))}
      {rows.length > waiting.length && (
        <div className="box"><h2>Decided</h2><ul className="alist">{rows.filter((r) => r.status !== "pending").map((r) => (
          <li key={r.id}><span>{r.profiles?.name}</span><small>{r.status}{r.note && `: ${r.note}`}</small></li>
        ))}</ul></div>
      )}
    </>
  );
}
