import Link from "next/link";
import { sendMessage } from "@/app/actions";
import Refresh from "@/components/Refresh";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/supabase-server";
import type { Message } from "@/lib/types";

export const metadata = { title: "Conversation" };
export default async function Page({ params }: { params: Promise<{ listing: string; renter: string }> }) {
  const { listing, renter } = await params;
  const { db, user } = await requireUser();
  const { data } = await db.from("messages").select("*").eq("listing_id", Number(listing) || 0).eq("renter_id", renter).order("created_at");
  return (
    <>
      <p><Link href="/messages">← Messages</Link></p>
      <Refresh />
      {((data ?? []) as Message[]).map((m) => (
        <div key={m.id} className={`box bubble ${m.sender_id === user.id ? "me" : ""}`}>
          {m.body}<div className="m">{new Date(m.created_at).toLocaleString("en-GB", { timeZone: "Europe/Madrid" })}</div>
        </div>
      ))}
      <form action={sendMessage} className="stack" key={data?.length}>
        <input type="hidden" name="listing_id" value={listing} /><input type="hidden" name="renter_id" value={renter} />
        <label>Message<textarea name="body" maxLength={2000} required /></label>
        <Submit>Send</Submit>
      </form>
    </>
  );
}
