import Link from "next/link";
import { requireUser } from "@/lib/supabase-server";
import type { Message } from "@/lib/types";

export const metadata = { title: "Messages" };
export default async function Page() {
  const { db, user } = await requireUser();
  const { data } = await db.from("messages").select("*, listings!messages_listing_id_fkey(title), profiles!messages_renter_id_fkey(name)")
    .order("created_at", { ascending: false }).limit(500);
  const threads = new Map<string, Message>();
  for (const m of (data ?? []) as Message[]) {
    const k = `${m.listing_id}/${m.renter_id}`;
    if (!threads.has(k)) threads.set(k, m);
  }
  return (
    <>
      <h1>Messages</h1>
      {threads.size === 0 && <div className="box">No messages yet.</div>}
      {[...threads].map(([k, m]) => (
        <div className="box" key={k}>
          <Link href={`/messages/${k}`}><b>{m.listings?.title}</b></Link><br />
          <span className="m">{m.renter_id === user.id ? "With the landlord" : `With ${m.profiles?.name}`}</span><br />
          {m.body.slice(0, 120)}
        </div>
      ))}
    </>
  );
}
