import Once from "@/components/Once";
import { sendTicket } from "@/app/actions-admin";
import Setup from "@/components/Setup";
import Submit from "@/components/Submit";
import { day } from "@/lib/admin";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "Help requests" };
type Row = { id: number; kind: string; subject: string; body: string; status: string; reply: string; created_at: string };

export default async function Page() {
  const { db, user } = await requireUser();
  const found = await db.from("tickets").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  const rows = (found.data ?? []) as Row[];
  return (
    <>
      <h1>Help requests</h1>
      <p className="m">Ask us a question or report a problem with a rental. In an emergency, contact the police.</p>
      <Setup show={found.error} />
      <form action={sendTicket} className="box stack"><Once />
        <label>Type<select name="kind"><option value="question">Question</option><option value="complaint">Complaint or dispute</option></select></label>
        <label>Subject<input name="subject" minLength={3} maxLength={120} required /></label>
        <label>What happened?<textarea name="body" minLength={3} maxLength={2000} required /></label>
        <Submit className="btn">Send</Submit>
      </form>
      {rows.map((r) => (
        <article className="box" key={r.id}>
          <h2>{r.subject}</h2>
          <p className="m">{day(r.created_at)} · {r.status === "open" ? "Waiting for a reply" : "Answered"}</p>
          <p className="note">{r.body}</p>
          {r.reply && <p className="note"><b>RentSpace:</b> {r.reply}</p>}
        </article>
      ))}
    </>
  );
}
