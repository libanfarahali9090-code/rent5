import { answerTicket } from "@/app/actions-admin";
import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Support" };
type Row = { id: number; subject: string; body: string; status: string; reply: string; created_at: string; profiles: { name: string } | null };

export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { db } = await requireAdmin();
  const kind = (await searchParams).kind === "complaint" ? "complaint" : "question";
  const found = await db.from("tickets").select("*, profiles!tickets_user_id_fkey(name)").eq("kind", kind)
    .order("status", { ascending: false }).order("created_at", { ascending: false }).limit(200);
  const rows = (found.data ?? []) as Row[];
  const title = kind === "complaint" ? "Disputes & complaints" : "Customer support";
  return (
    <>
      <PageHead title={title} group="Support" note={`${rows.filter((r) => r.status === "open").length} open.`} />
      <Setup show={found.error} />
      {!found.error && rows.length === 0 && <div className="box empty">Nothing here yet.</div>}
      {rows.map((r) => (
        <article className="box stack" key={r.id}>
          <h2>{r.subject}</h2>
          <p className="m">{r.profiles?.name} · {day(r.created_at)} · {r.status}</p>
          <p className="note">{r.body}</p>
          {r.reply ? <p className="note"><b>Reply:</b> {r.reply}</p> : (
            <form action={answerTicket} className="stack">
              <input type="hidden" name="id" value={r.id} /><input type="hidden" name="kind" value={kind} />
              <label>Reply<textarea name="reply" minLength={3} maxLength={2000} required /></label>
              <Submit className="btn">Send reply and close</Submit>
            </form>
          )}
        </article>
      ))}
    </>
  );
}
