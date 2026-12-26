import Link from "next/link";
import { notFound } from "next/navigation";
import { setBlocked } from "@/app/actions";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "Admin" };
type Report = { id: number; listing_id: number; reason: string; listings: { title: string; blocked: boolean } | null };

export default async function Page() {
  const { db, user } = await requireUser();
  const me = await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  if (!me.data?.is_admin) notFound();
  const { data } = await db.from("reports").select("*, listings!reports_listing_id_fkey(title,blocked)").order("created_at", { ascending: false });
  const reports = (data ?? []) as Report[];
  return (
    <>
      <h1>Reports</h1>
      {reports.length === 0 && <div className="box">No reports.</div>}
      {reports.map((r) => (
        <div className="box row" key={r.id}>
          <span><Link href={`/listings/${r.listing_id}`}>{r.listings?.title}</Link><br />{r.reason}</span>
          <form action={setBlocked}>
            <input type="hidden" name="id" value={r.listing_id} /><input type="hidden" name="value" value={String(!r.listings?.blocked)} />
            <Submit className="btn alt">{r.listings?.blocked ? "Unhide" : "Hide listing"}</Submit>
          </form>
        </div>
      ))}
    </>
  );
}
