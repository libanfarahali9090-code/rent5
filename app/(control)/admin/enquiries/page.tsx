import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import { day, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Enquiries & messages" };
type Row = { listing_id: number; title: string; renter: string; messages: number; answered: boolean; last_at: string };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.rpc("enquiry_stats");
  const rows = (found.data ?? []) as Row[];
  return (
    <>
      <PageHead title="Enquiries & messages" group="Rentals" note="Activity only. What people write to each other stays private." />
      <Setup show={found.error} />
      <div className="box atable"><table>
        <thead><tr><th>Listing</th><th>From</th><th>Messages</th><th>Landlord replied</th><th>Last</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td><a href={`/listings/${r.listing_id}`}>{r.title}</a></td><td>{r.renter}</td><td>{r.messages}</td><td>{r.answered ? "Yes" : "Not yet"}</td><td>{day(r.last_at)}</td></tr>)}</tbody>
      </table>{!found.error && rows.length === 0 && <p className="empty">No enquiries yet.</p>}</div>
    </>
  );
}
