import { Suspense } from "react";
import ControlShell from "@/components/ControlShell";
import { requireUser } from "@/lib/supabase-server";

/** One control centre for everyone. Administrators also get the site-wide tools. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const { db, user } = await requireUser();
  const count = { count: "exact" as const, head: true };
  const [me, admin, unread] = await Promise.all([
    db.from("profiles").select("name").eq("id", user.id).maybeSingle(),
    db.rpc("is_admin"),
    db.from("notifications").select("id", count).eq("read", false),
  ]);
  const badges: Record<string, number> = { "/notifications": unread.count ?? 0 };
  if (admin.data === true) {
    const [waiting, reports] = await Promise.all([
      db.from("listings").select("id", count).eq("status", "pending"),
      db.from("reports").select("listing_id, listings!reports_listing_id_fkey(blocked)").limit(500),
    ]);
    badges["/admin/approvals"] = waiting.count ?? 0;
    badges["/admin/reports"] = new Set(((reports.data ?? []) as unknown as { listing_id: number; listings: { blocked: boolean } | null }[])
      .filter((r) => !r.listings?.blocked).map((r) => r.listing_id)).size;
  }
  return (
    <Suspense>
      <ControlShell name={me.data?.name ?? "Member"} admin={admin.data === true} badges={badges}>{children}</ControlShell>
    </Suspense>
  );
}
