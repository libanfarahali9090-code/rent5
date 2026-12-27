import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { reviewListing } from "@/app/actions";
import PageHead from "@/components/PageHead";
import { day, requireAdmin } from "@/lib/admin";
import { fieldsFor } from "@/lib/fields";
import { money, type Listing } from "@/lib/types";

export const metadata = { title: "Property approvals" };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { db } = await requireAdmin();
  const { error } = await searchParams;
  const found = await db.from("listings").select("*, profiles!listings_owner_id_fkey(name)", { count: "exact" })
    .eq("status", "pending").order("updated_at").limit(20);
  const pending = (found.data ?? []) as (Listing & { profiles: { name: string } | null })[];
  return (
    <>
      <PageHead title="Property approvals" group="Properties" note={`${found.count ?? 0} waiting, oldest first.`} />
      {(error || found.error) && <p className="box error" role="alert">{error ?? "The list could not be loaded."}</p>}
      {!found.error && pending.length === 0 && <div className="box empty"><CircleCheck /> No listings waiting.</div>}
      {pending.map((l) => (
        <article className="box approve" key={l.id}>
          <div className="photos">{l.photos.map((u, i) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`Photo ${i + 1} of ${l.title}`} /></a>)}</div>
          <h2><Link href={`/listings/${l.id}`}>{l.title}</Link></h2>
          <p className="m">{l.type} · {l.area}, {l.city} · {money(l.price)}/month · {l.profiles?.name} · changed {day(l.updated_at)}</p>
          <p>{l.description || "No description."}</p>
          <p className="m">{fieldsFor(l.type).filter((f) => l.details?.[f.key] != null).map((f) => `${f.label}: ${l.details[f.key] === true ? "Yes" : l.details[f.key]}`).join(" · ")}</p>
          <form action={reviewListing}>
            <input type="hidden" name="id" value={l.id} /><input type="hidden" name="seen" value={l.updated_at} />
            <input name="reason" maxLength={500} placeholder="Reason (needed to reject)" aria-label="Reason for rejecting" />
            <button className="btn" name="decision" value="approve">Approve</button>
            <button className="btn danger" name="decision" value="reject">Reject</button>
          </form>
        </article>
      ))}
    </>
  );
}
