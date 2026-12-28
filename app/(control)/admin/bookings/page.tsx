import PageHead from "@/components/PageHead";
import { day, requireAdmin } from "@/lib/admin";
import { BOOKING_ENABLED } from "@/lib/types";

export const metadata = { title: "Bookings" };
type Row = { id: number; listing_id: number; move_in: string; move_out: string; status: string; listings: { title: string } | null; profiles: { name: string } | null };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("bookings").select("*, listings!bookings_listing_id_fkey(title), profiles!bookings_renter_id_fkey(name)").order("created_at", { ascending: false }).limit(200);
  const rows = (found.data ?? []) as Row[];
  return (
    <>
      <PageHead title="Bookings" group="Rentals" note={`${rows.length} found.`} />
      {!BOOKING_ENABLED && <p className="box">Online booking is switched off until the legal rules are confirmed, so no new bookings can arrive.</p>}
      {found.error && <p className="box error" role="alert">Bookings could not be loaded.</p>}
      <div className="box atable"><table>
        <thead><tr><th>Listing</th><th>Tenant</th><th>Move in</th><th>Move out</th><th>Status</th></tr></thead>
        <tbody>{rows.map((b) => <tr key={b.id}><td><a href={`/listings/${b.listing_id}`}>{b.listings?.title}</a></td><td>{b.profiles?.name}</td><td>{day(b.move_in)}</td><td>{day(b.move_out)}</td><td>{b.status}</td></tr>)}</tbody>
      </table>{!found.error && rows.length === 0 && <p className="empty">No bookings yet.</p>}</div>
    </>
  );
}
