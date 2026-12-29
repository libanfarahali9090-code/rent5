import Link from "next/link";
import { Suspense } from "react";
import ControlShell from "@/components/ControlShell";
import { isAdmin, requireUser } from "@/lib/supabase-server";
import "./control.css";

/** One control centre for everyone. Administrators also get the site-wide tools. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const { db, user } = await requireUser();
  const count = { count: "exact" as const, head: true };
  const [me, admin, unread, suspension, agency] = await Promise.all([
    db.from("profiles").select("name").eq("id", user.id).maybeSingle(),
    isAdmin(),
    db.from("notifications").select("id", count).eq("read", false),
    // Returns nothing until migration 0005 has been run
    db.from("suspensions").select("reason").eq("user_id", user.id).maybeSingle(),
    db.from("user_roles").select("role").eq("user_id", user.id).eq("role", "agency").maybeSingle(),
  ]);
  const badges: Record<string, number> = { "/notifications": unread.count ?? 0 };
  if (admin) {
    const [waiting, reports, disputes] = await Promise.all([
      db.from("listings").select("id", count).eq("status", "pending"),
      db.from("reports").select("listing_id, listings!reports_listing_id_fkey(blocked)").limit(500),
      db.from("deposits").select("id", count).eq("status", "disputed"),
    ]);
    badges["/admin/deposits"] = disputes.count ?? 0;
    badges["/admin/approvals"] = waiting.count ?? 0;
    badges["/admin/reports"] = new Set(((reports.data ?? []) as unknown as { listing_id: number; listings: { blocked: boolean } | null }[])
      .filter((r) => !r.listings?.blocked).map((r) => r.listing_id)).size;
  }
  return (
    <Suspense>
      <ControlShell name={me.data?.name ?? "Member"} admin={admin} agent={!!agency.data} badges={badges}>
        {suspension.data && <p className="box error" role="alert">Your account is blocked, so your homes are hidden and you cannot post or send messages.{suspension.data.reason && ` Reason: ${suspension.data.reason}`} <Link href="/contact">Contact us</Link></p>}
        {children}
      </ControlShell>
    </Suspense>
  );
}
