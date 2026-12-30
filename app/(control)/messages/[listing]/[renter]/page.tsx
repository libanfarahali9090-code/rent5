import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import Chat from "@/components/Chat";
import Refresh from "@/components/Refresh";
import Threads from "@/components/Threads";
import { requireUser } from "@/lib/supabase-server";
import { money, type Message } from "@/lib/types";

export const metadata = { title: "Conversation" };
export default async function Page({ params }: { params: Promise<{ listing: string; renter: string }> }) {
  const { listing, renter } = await params;
  const { db, user } = await requireUser();
  const id = Number(listing) || 0;
  const [messages, home] = await Promise.all([
    db.from("messages").select("*").eq("listing_id", id).eq("renter_id", renter).order("created_at"),
    db.from("listings").select("title,area,price,photos").eq("id", id).maybeSingle(),
  ]);
  const list = (messages.data ?? []) as Message[];
  const time = (d: string) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });
  return (
    <div className="inbox open">
      <Threads active={`${listing}/${renter}`} />
      <section className="box conversation">
        <Refresh />
        <header className="about">
          <Link href="/messages" className="backlink" aria-label="Back to messages"><ArrowLeft /></Link>
          {home.data?.photos[0] ? <img src={home.data.photos[0]} alt="" /> : <span className="noimg" />}
          {home.data ? (
            <Link href={`/listings/${id}`}><b>{home.data.title}</b><span className="m">{home.data.area} · {money(home.data.price)} / month</span></Link>
          ) : <b>Listing no longer available</b>}
        </header>
        <Chat listing={listing} renter={renter} count={list.length}>
          {list.map((m) => (
            <div key={m.id} className={`bubble msg ${m.sender_id === user.id ? "me" : ""}`}>
              {m.body}<small>{time(m.created_at)}</small>
            </div>
          ))}
        </Chat>
      </section>
    </div>
  );
}
