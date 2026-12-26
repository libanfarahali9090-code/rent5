import Link from "next/link";
import { setBooking } from "@/app/actions";
import Cards from "@/components/Cards";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/supabase-server";
import type { Booking, Listing } from "@/lib/types";

export const metadata = { title: "Dashboard" };

function Decide({ id, status, label }: { id: number; status: string; label: string }) {
  return (
    <form action={setBooking} className="inline">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={status} />
      <Submit className="btn alt">{label}</Submit>{" "}
    </form>
  );
}

export default async function Page() {
  const { db, user } = await requireUser();
  const [mine, books] = await Promise.all([
    db.from("listings").select("*").eq("owner_id", user.id).order("created_at", { ascending: false }),
    db.from("bookings").select("*, listings!bookings_listing_id_fkey(title,owner_id), profiles!bookings_renter_id_fkey(name)").order("created_at", { ascending: false }),
  ]);
  const all = (books.data ?? []) as Booking[];
  const got = all.filter((b) => b.listings?.owner_id === user.id), sent = all.filter((b) => b.renter_id === user.id);
  const rows = (list: Booking[], owner: boolean) => list.length === 0 ? <div className="box">None yet.</div> : list.map((b) => (
    <div className="box row" key={b.id}>
      <span>
        <Link href={`/listings/${b.listing_id}`}>{b.listings?.title}</Link><br />
        {b.move_in} to {b.move_out} · <b>{b.status}</b><br />
        <span className="m">{owner ? `From ${b.profiles?.name}: ` : "Your reason: "}{b.reason}</span>
      </span>
      <span>
        {owner && b.status === "requested" && <><Decide id={b.id} status="approved" label="Approve" /><Decide id={b.id} status="declined" label="Decline" /></>}
        {!owner && (b.status === "requested" || b.status === "approved") && <Decide id={b.id} status="cancelled" label="Cancel" />}
        <Link href={`/messages/${b.listing_id}/${b.renter_id}`}>Message</Link>
      </span>
    </div>
  ));
  return (
    <>
      <h1>Dashboard</h1>
      <h2>Requests for your homes</h2>{rows(got, true)}
      <h2>Your booking requests</h2>{rows(sent, false)}
      <h2>Your listings</h2><Cards items={(mine.data ?? []) as Listing[]} empty={<Link href="/listings/new">Add your first listing</Link>} />
    </>
  );
}
