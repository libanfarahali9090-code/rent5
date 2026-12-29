import { addPromo, deletePromo } from "@/app/actions-money";
import PageHead from "@/components/PageHead";
import PromoImage from "@/components/PromoImage";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Promo banners" };
type Row = { id: number; title: string; body: string; link: string; image: string; starts: string; ends: string };

export default async function Page() {
  const { db, user } = await requireAdmin();
  const found = await db.from("promos").select("*").order("id", { ascending: false }).limit(100);
  const rows = (found.data ?? []) as Row[];
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
  return (
    <>
      <PageHead title="Promo banners" group="Website" note="Your own adverts on the home page. Each one shows between its two dates." />
      {found.error ? <SetupNotice file="0008_deposits_agents_promos.sql" /> : (
        <>
          <form className="box aform" action={addPromo}>
            <label>Headline<input name="title" minLength={3} maxLength={60} required /></label>
            <label>Short text (optional)<input name="body" maxLength={140} /></label>
            <label>Where it goes<input name="link" placeholder="/properties" maxLength={300} required /><small>A page here, or an address starting with https://</small></label>
            <PromoImage userId={user.id} />
            <label>First day<input name="starts" type="date" defaultValue={today} required /></label>
            <label>Last day<input name="ends" type="date" min={today} required /></label>
            <Submit>Save banner</Submit>
          </form>
          {rows.length === 0 && <div className="box empty">No banners yet.</div>}
          {rows.map((r) => (
            <article className="box row" key={r.id}>
              <span><b>{r.title}</b> <span className={r.starts <= today && r.ends >= today ? "pill" : "pill bad"}>{r.ends < today ? "Ended" : r.starts > today ? "Scheduled" : "Showing now"}</span><br />{r.body}<br />
                <small className="m">{day(r.starts)} to {day(r.ends)} · {r.link}</small></span>
              <form action={deletePromo}><input type="hidden" name="id" value={r.id} /><Submit className="btn alt" confirmText="Remove this banner?">Remove</Submit></form>
            </article>
          ))}
        </>
      )}
    </>
  );
}
