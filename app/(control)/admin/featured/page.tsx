import { setFeatured } from "@/app/actions-admin";
import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import Submit from "@/components/Submit";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/types";

export const metadata = { title: "Featured listings" };
type Row = { id: number; title: string; area: string; city: string; price: number; featured: boolean };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("listings").select("id,title,area,city,price,featured").eq("status", "published").eq("blocked", false)
    .order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(200);
  const rows = (found.data ?? []) as Row[];
  return (
    <>
      <PageHead title="Featured listings" group="Properties" note="Featured homes appear first on the home page." />
      <Setup show={found.error} />
      <div className="box atable"><table>
        <thead><tr><th>Listing</th><th>Area</th><th>Rent</th><th>Featured</th></tr></thead>
        <tbody>{rows.map((l) => (
          <tr key={l.id}><td><a href={`/listings/${l.id}`}>{l.title}</a></td><td>{l.area}, {l.city}</td><td>{money(l.price)}</td>
            <td><form action={setFeatured}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="value" value={String(!l.featured)} />
              <Submit className={l.featured ? "btn" : "btn alt"}>{l.featured ? "Remove" : "Feature"}</Submit></form></td></tr>
        ))}</tbody>
      </table>{!found.error && rows.length === 0 && <p className="empty">No live listings yet.</p>}</div>
    </>
  );
}
