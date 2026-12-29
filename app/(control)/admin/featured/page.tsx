import Link from "next/link";
import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { clean, requireAdmin } from "@/lib/admin";
import { money } from "@/lib/types";
import { setFeatured } from "../manage";

export const metadata = { title: "Featured listings" };
type Home = { id: number; title: string; area: string; city: string; price: number; photos: string[]; published: boolean; blocked: boolean };
const COLS = "id,title,area,city,price,photos,published,blocked";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db } = await requireAdmin();
  const q = clean((await searchParams).q);
  const picks = await db.from("featured").select(`*, listings!featured_listing_id_fkey(${COLS})`).order("created_at", { ascending: false });
  let find = db.from("listings").select(COLS).eq("published", true).eq("blocked", false).order("created_at", { ascending: false }).limit(20);
  if (q) find = find.or(`title.ilike.%${q}%,area.ilike.%${q}%`);
  const live = await find;
  const chosen = ((picks.data ?? []) as unknown as { listings: Home; expires_at?: string | null }[])
    .filter((p) => !p.expires_at || new Date(p.expires_at) > new Date()).map((p) => p.listings);
  const rest = ((live.data ?? []) as Home[]).filter((h) => !chosen.some((c) => c.id === h.id));

  const list = (homes: Home[], on: boolean) => (
    <div className="box atable">
      <table>
        <tbody>
          {homes.map((h) => (
            <tr key={h.id}>
              <td className="aprop">{h.photos[0] ? <img src={h.photos[0]} alt="" /> : <span className="noimg" />}<span><Link href={`/listings/${h.id}`}>{h.title}</Link><small>{h.area}, {h.city}</small></span></td>
              <td>{money(h.price)}</td>
              <td>{on && (h.blocked || !h.published) && <span className="pill bad">Not showing</span>}</td>
              <td>
                <form action={setFeatured}>
                  <input type="hidden" name="id" value={h.id} /><input type="hidden" name="value" value={String(!on)} />
                  <Submit className={on ? "btn danger" : "btn"}>{on ? "Remove" : "Feature"}</Submit>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {homes.length === 0 && <p className="empty">{on ? "No homes are featured yet." : "No other live listings match."}</p>}
    </div>
  );
  return (
    <>
      <PageHead title="Featured listings" group="Properties" note="Featured homes appear first on the home page. Removing a paid one does not refund it." />
      {picks.error ? <SetupNotice /> : (
        <>
          <h2>On the home page</h2>
          {list(chosen, true)}
          <h2>Add a home</h2>
          <form className="box afilters" action="/admin/featured" key={q}>
            <input name="q" defaultValue={q} placeholder="Search title or area" aria-label="Search title or area" />
            <button className="btn">Search</button>
          </form>
          {list(rest, false)}
        </>
      )}
    </>
  );
}
