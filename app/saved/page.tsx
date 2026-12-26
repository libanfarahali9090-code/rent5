import Cards from "@/components/Cards";
import { requireUser } from "@/lib/supabase-server";
import type { Listing } from "@/lib/types";

export const metadata = { title: "Saved homes" };
export default async function Page() {
  const { db } = await requireUser();
  const { data } = await db.from("favorites").select("listings!favorites_listing_id_fkey(*)");
  const items = ((data ?? []) as unknown as { listings: Listing | null }[]).flatMap((r) => (r.listings ? [r.listings] : []));
  return <><h1>Saved homes</h1><Cards items={items} empty="Nothing saved yet." /></>;
}
