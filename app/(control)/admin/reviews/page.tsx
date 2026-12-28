import { hideReview } from "@/app/actions-admin";
import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import Submit from "@/components/Submit";
import { day, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Reviews & ratings" };
type Row = { id: number; listing_id: number; rating: number; body: string; hidden: boolean; created_at: string; listings: { title: string } | null; profiles: { name: string } | null };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("reviews").select("*, listings!reviews_listing_id_fkey(title), profiles!reviews_user_id_fkey(name)").order("created_at", { ascending: false }).limit(200);
  const rows = (found.data ?? []) as Row[];
  return (
    <>
      <PageHead title="Reviews & ratings" group="Trust & safety" note="Only people who messaged a landlord and got an answer can review." />
      <Setup show={found.error} />
      {!found.error && rows.length === 0 && <div className="box empty">No reviews yet.</div>}
      {rows.map((r) => (
        <article className="box row" key={r.id}>
          <span><b>{"★".repeat(r.rating)}</b> <a href={`/listings/${r.listing_id}`}>{r.listings?.title}</a><br />{r.body}<br />
            <small className="m">{r.profiles?.name} · {day(r.created_at)}{r.hidden && " · hidden"}</small></span>
          <form action={hideReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="value" value={String(!r.hidden)} />
            <Submit className="btn alt">{r.hidden ? "Restore" : "Hide"}</Submit></form>
        </article>
      ))}
    </>
  );
}
