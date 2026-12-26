import Link from "next/link";
import { session } from "@/lib/supabase-server";

type Row = {
  listing_id: number; renter_id: string; sender_id: string; body: string; created_at: string;
  listings: { title: string; photos: string[] } | null; profiles: { name: string } | null;
};

/** The conversation list, newest first */
export default async function Threads({ active }: { active?: string }) {
  const { db, user } = await session();
  const { data } = await db.from("messages")
    .select("*, listings!messages_listing_id_fkey(title,photos), profiles!messages_renter_id_fkey(name)")
    .order("created_at", { ascending: false }).limit(500);
  const threads = new Map<string, Row>();
  for (const m of (data ?? []) as Row[]) {
    const k = `${m.listing_id}/${m.renter_id}`;
    if (!threads.has(k)) threads.set(k, m);
  }
  return (
    <nav className="threads" aria-label="Conversations">
      {threads.size === 0 && <p className="m">No messages yet. Open a home and tap “Contact landlord”.</p>}
      {[...threads].map(([k, m]) => (
        <Link key={k} href={`/messages/${k}`} className={k === active ? "on" : ""}>
          {m.listings?.photos[0] ? <img src={m.listings.photos[0]} alt="" /> : <span className="noimg" />}
          <span className="text">
            <b>{m.renter_id === user?.id ? "Landlord" : m.profiles?.name}</b>
            <span className="m">{m.listings?.title}</span>
            <span>{m.sender_id === user?.id ? "You: " : ""}{m.body}</span>
          </span>
          <small>{new Date(m.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Addis_Ababa" })}</small>
        </Link>
      ))}
    </nav>
  );
}
