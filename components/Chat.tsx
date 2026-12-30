"use client";
import { useOptimistic, type ReactNode } from "react";
import { sendMessage } from "@/app/actions";
import ChatScroll from "@/components/ChatScroll";
import Once from "@/components/Once";
import Submit from "@/components/Submit";

/** The conversation and its reply box. A sent message shows straight away, marked until it is saved. */
export default function Chat({ listing, renter, count, children }: { listing: string; renter: string; count: number; children: ReactNode }) {
  const [sending, add] = useOptimistic<string[], string>([], (list, body) => [...list, body]);
  return (
    <>
      <ChatScroll count={count + sending.length}>
        {count === 0 && sending.length === 0 && <p className="m">No messages yet. Say hello.</p>}
        {children}
        {sending.map((body, i) => <div key={i} className="bubble msg me sending">{body}<small>Sending…</small></div>)}
      </ChatScroll>
      <form action={async (f) => { add(String(f.get("body"))); await sendMessage(f); }} className="composer">
        <input type="hidden" name="listing_id" value={listing} /><input type="hidden" name="renter_id" value={renter} />
        <Once />
        <textarea name="body" rows={2} maxLength={2000} placeholder="Write a message…" aria-label="Message" required />
        <Submit>Send</Submit>
      </form>
    </>
  );
}
