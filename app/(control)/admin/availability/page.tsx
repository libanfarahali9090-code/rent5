import PageHead from "@/components/PageHead";
import { day, requireAdmin } from "@/lib/admin";
import { State } from "@/lib/status";

export const metadata = { title: "Availability" };
type Row = { id: number; title: string; area: string; city: string; status: string; blocked: boolean; details: { available_from?: string } | null };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("listings").select("id,title,area,city,status,blocked,details").in("status", ["published", "paused", "unavailable"]).order("created_at", { ascending: false }).limit(500);
  const rows = (found.data ?? []) as Row[];
  return (
    <>
      <PageHead title="Availability" group="Rentals" note="Which approved homes can be rented now. Owners change this from their dashboard." />
      {found.error && <p className="box error" role="alert">The list could not be loaded.</p>}
      <div className="box atable"><table>
        <thead><tr><th>Listing</th><th>Area</th><th>Status</th><th>Available from</th></tr></thead>
        <tbody>{rows.map((l) => <tr key={l.id}><td><a href={`/listings/${l.id}`}>{l.title}</a></td><td>{l.area}, {l.city}</td><td><State h={l} /></td><td>{l.details?.available_from ? day(l.details.available_from) : "Not given"}</td></tr>)}</tbody>
      </table>{!found.error && rows.length === 0 && <p className="empty">No approved homes yet.</p>}</div>
    </>
  );
}
