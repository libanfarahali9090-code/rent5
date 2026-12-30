import Once from "@/components/Once";
import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";
import { announce } from "../manage";

export const metadata = { title: "Announcements" };

export default async function Page() {
  const { db } = await requireAdmin();
  const sent = await db.from("admin_log").select("id,action,detail,created_at").ilike("action", "Sent an announcement%").order("id", { ascending: false }).limit(10);
  return (
    <>
      <PageHead title="Announcements" group="Website" note="Send a notification to every member who is not blocked." />
      {sent.error ? <SetupNotice /> : (
        <>
          <form className="box aform" action={announce}><Once />
            <label>Message<textarea name="body" rows={3} required minLength={3} maxLength={200} /></label>
            <label>Page it opens<input name="link" defaultValue="/" maxLength={200} /><small>A page on this website, for example /properties</small></label>
            <Submit confirmText="Send this to every member? It cannot be taken back.">Send announcement</Submit>
          </form>
          <section className="box">
            <h2>Sent before</h2>
            {sent.data.length === 0 && <p className="m">Nothing sent yet.</p>}
            <ul className="alist">{sent.data.map((r) => <li key={r.id}><span>{r.detail}</span><small>{day(r.created_at)}</small></li>)}</ul>
          </section>
        </>
      )}
    </>
  );
}
