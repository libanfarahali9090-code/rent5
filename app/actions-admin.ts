"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { once } from "@/lib/once";
import { requireUser } from "@/lib/supabase-server";

// Every change here is checked again by the database rules
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
function done(path: string, error: { message: string } | null, note: string): never {
  revalidatePath("/", "layout");
  const [page, query = ""] = path.split("?");
  const q = new URLSearchParams(query);
  q.set(error ? "error" : "note", error ? error.message : note);
  redirect(`${page}?${q}`);
}

export async function answerTicket(f: FormData) {
  const { db } = await requireUser();
  const { error } = await db.rpc("answer_ticket", { ticket: Number(f.get("id")), answer: text(f, "reply") });
  done(f.get("kind") === "complaint" ? "/admin/support?kind=complaint" : "/admin/support", error, "Reply sent.");
}
export async function sendTicket(f: FormData) {
  const { db } = await requireUser();
  const { error } = await once(db, f, () => db.from("tickets").insert({ kind: text(f, "kind"), subject: text(f, "subject"), body: text(f, "body") }));
  done("/support", error, "Sent. You will get a notification when we reply.");
}
export async function addReview(f: FormData) {
  const { db } = await requireUser();
  const listing_id = Number(f.get("listing_id"));
  const { error } = await db.from("reviews").insert({ listing_id, rating: Number(f.get("rating")), body: text(f, "body") });
  done(`/listings/${listing_id}`, error, "Thank you for your review.");
}
export async function hideReview(f: FormData) {
  const { db } = await requireUser();
  const value = f.get("value") === "true";
  const { error } = await db.rpc("hide_review", { review: Number(f.get("id")), value });
  done("/admin/reviews", error, value ? "Review hidden." : "Review restored.");
}
/** The photo is uploaded from the browser first; this records the request */
export async function submitVerification(path: string): Promise<string> {
  const { db } = await requireUser();
  const { error } = await db.from("verifications").insert({ path });
  if (error) {
    await db.storage.from("ids").remove([path]);
    return error.message;
  }
  revalidatePath("/verify");
  return "";
}
export async function reviewVerification(f: FormData) {
  const { db } = await requireUser();
  const id = Number(f.get("id")), approve = f.get("decision") === "approve";
  const { data } = await db.from("verifications").select("path").eq("id", id).maybeSingle();
  const { error } = await db.rpc("review_verification", { request: id, approve, reason: text(f, "reason") });
  // The document is not kept once it has been judged
  if (!error && data?.path) await db.storage.from("ids").remove([data.path]);
  done("/admin/verification", error, approve ? "Approved. The document was deleted." : "Rejected. The document was deleted.");
}
