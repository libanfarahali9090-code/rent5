import { Suspense } from "react";
import AdminShell from "@/components/AdminShell";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { db, user } = await requireAdmin();
  const [me, waiting, reports] = await Promise.all([
    db.from("profiles").select("name").eq("id", user.id).maybeSingle(),
    db.from("listings").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("reports").select("listing_id, listings!reports_listing_id_fkey(blocked)").limit(500),
  ]);
  const open = new Set(((reports.data ?? []) as unknown as { listing_id: number; listings: { blocked: boolean } | null }[])
    .filter((r) => !r.listings?.blocked).map((r) => r.listing_id));
  return (
    <Suspense>
      <AdminShell name={me.data?.name ?? "Administrator"} waiting={waiting.count ?? 0} reports={open.size}>{children}</AdminShell>
    </Suspense>
  );
}
