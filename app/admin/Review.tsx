"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { reviewListing } from "@/app/actions";

/** Cover and thumbnails that open in a full screen viewer */
export function Photos({ photos, title }: { photos: string[]; title: string }) {
  const box = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  if (!photos.length) return <span className="adm-cover" />;
  const show = (n: number) => { setI(n); box.current?.showModal(); };
  const step = (d: number) => setI((i + d + photos.length) % photos.length);
  return (
    <>
      <button type="button" className="adm-shot" onClick={() => show(0)}>
        <img className="adm-cover" src={photos[0]} alt={`Cover photo of ${title}`} />
        <span>{photos.length} photo{photos.length > 1 ? "s" : ""}</span>
      </button>
      {photos.length > 1 && (
        <div className="adm-thumbs">
          {photos.slice(1).map((u, n) => <button type="button" className="adm-shot" key={u} onClick={() => show(n + 1)}><img src={u} alt={`Photo ${n + 2}`} /></button>)}
        </div>
      )}
      <dialog ref={box} className="adm-light" aria-label={`Photos of ${title}`}
        onClick={(e) => e.target === box.current && box.current?.close()}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
        <img key={i} src={photos[i]} alt={`${title}, photo ${i + 1}`} />
        <div>
          <button type="button" onClick={() => step(-1)} aria-label="Previous photo"><ChevronLeft /></button>
          <span>{i + 1} of {photos.length}</span>
          <button type="button" onClick={() => step(1)} aria-label="Next photo"><ChevronRight /></button>
          <button type="button" onClick={() => box.current?.close()} aria-label="Close photos"><X /></button>
        </div>
      </dialog>
    </>
  );
}

const REASONS = ["Photos are unclear or do not show the home", "The price looks wrong", "The location does not match", "The description is missing details"];

function Buttons({ ready }: { ready: boolean }) {
  const { pending, data } = useFormStatus();
  const choice = pending ? data?.get("decision") : null;
  return (
    <>
      {/* Reject comes first: Enter in the reason box can then never approve */}
      <button className="btn reject" name="decision" value="reject" disabled={pending || !ready}>{choice === "reject" && <i className="adm-spin" />}Reject listing</button>
      <button className="btn approve-btn" name="decision" value="approve" disabled={pending}>{choice === "approve" && <i className="adm-spin" />}Approve listing</button>
    </>
  );
}

export function Decide({ id, seen }: { id: number; seen: string }) {
  const [reason, setReason] = useState("");
  return (
    <form action={reviewListing} className="adm-decide">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="seen" value={seen} />
      <div className="adm-reasons" role="group" aria-label="Common reasons for rejecting">
        {REASONS.map((r) => <button type="button" key={r} aria-pressed={reason === r} onClick={() => setReason(reason === r ? "" : r)}>{r}</button>)}
      </div>
      <input name="reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="To reject, pick a reason or write one" aria-label="Reason for rejecting" />
      <Buttons ready={reason.trim().length >= 3} />
    </form>
  );
}
