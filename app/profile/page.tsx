import { Bell, Building2, ChevronRight, CircleHelp, Heart, KeyRound, LayoutDashboard, LogOut, MessageCircle, Shield, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { logOut } from "@/app/actions";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "Profile" };

export default async function Page() {
  const { db, user } = await requireUser();
  const count = { count: "exact" as const, head: true };
  const [profile, saved, mine, unread, admin] = await Promise.all([
    db.from("profiles").select("name").eq("id", user.id).maybeSingle(),
    db.from("favorites").select("listing_id", count),
    db.from("listings").select("id", count).eq("owner_id", user.id),
    db.from("notifications").select("id", count).eq("read", false),
    db.rpc("is_admin"),
  ]);
  const name: string = profile.data?.name ?? "Member";

  const row = (href: string, Icon: LucideIcon, label: string, hint: string) => (
    <Link key={href} href={href}><i><Icon /></i><span>{label}<small>{hint}</small></span><ChevronRight /></Link>
  );

  return (
    <div className="profile">
      <div className="member">
        <span className="avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <div><h1>{name}</h1><p>{user.email}</p></div>
      </div>
      <nav className="rows" aria-label="Your account">
        {row("/saved", Heart, "Saved homes", `${saved.count ?? 0} saved`)}
        {row("/dashboard#listings", Building2, "My listings", `${mine.count ?? 0} listed by you`)}
        {row("/messages", MessageCircle, "Messages", "Talk with landlords and renters")}
        {row("/notifications", Bell, "Notifications", unread.count ? `${unread.count} new` : "Nothing new")}
        {row("/dashboard", LayoutDashboard, "Dashboard", "Manage your homes")}
        {row("/reset", KeyRound, "Password", "Change your password")}
        {row("/help", CircleHelp, "Help", "Answers and support")}
        {admin.data === true && row("/admin", Shield, "Admin centre", "Approvals and reports")}
        <form action={logOut}><button><i><LogOut /></i><span>Log out</span></button></form>
      </nav>
      <div className="helpcard">
        <h2>Have a home to rent?</h2>
        <p>Add photos and a monthly rent. An administrator reviews each listing before it goes live.</p>
        <Link className="btn gold" href="/listings/new">List your property</Link>
      </div>
    </div>
  );
}
