import Link from "next/link";
import { markRead } from "@/app/actions";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "Notifications" };

export default async function Page() {
  const { db } = await requireUser();
  const { data } = await db.from("notifications").select("*").order("created_at", { ascending: false }).limit(50);
  const rows = (data ?? []) as { id: number; body: string; link: string; read: boolean; created_at: string }[];
  return (
    <div className="places">
      <p><Link href="/dashboard">← Dashboard</Link></p>
      <h1>Notifications</h1>
      {rows.some((n) => !n.read) && <form action={markRead}><Submit className="btn alt">Mark all as read</Submit></form>}
      {rows.length === 0 && <p className="box">Nothing yet.</p>}
      {rows.map((n) => (
        <Link key={n.id} className={`box note${n.read ? "" : " new"}`} href={n.link}>
          {!n.read && <b>New · </b>}{n.body}
          <span className="m">{new Date(n.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" })}</span>
        </Link>
      ))}
    </div>
  );
}
