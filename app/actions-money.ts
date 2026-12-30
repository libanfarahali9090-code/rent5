"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { once } from "@/lib/once";
import { requireUser } from "@/lib/supabase-server";

// The database checks who may do each of these, so they only pass the request on
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const birr = (f: FormData, k: string) => (/^[0-9]{1,8}$/.test(text(f, k)) ? Number(text(f, k)) : -1);
function done(path: string, error: { message: string } | null, note: string): never {
  revalidatePath("/", "layout");
  redirect(`${path}?${new URLSearchParams(error ? { error: error.message } : { note })}`);
}

export async function recordDeposit(f: FormData) {
  const { db } = await requireUser();
  const [listing, tenant] = text(f, "who").split(":");
  const { error } = await once(db, f, () => db.rpc("record_deposit", { listing: Number(listing), tenant, birr: birr(f, "amount") }));
  done("/deposits", error, "Recorded. Your tenant has been asked to confirm it.");
}
export async function answerDeposit(f: FormData) {
  const { db } = await requireUser();
  const agree = f.get("agree") === "true";
  const { error } = await db.rpc("answer_deposit", { deposit: Number(f.get("id")), agree, reason: text(f, "reason") });
  done("/deposits", error, agree ? "Confirmed." : "Sent to RentSpace to decide.");
}
export async function returnDeposit(f: FormData) {
  const { db } = await requireUser();
  const { error } = await db.rpc("return_deposit", { deposit: Number(f.get("id")), birr: birr(f, "returned"), reason: text(f, "reason") });
  done("/deposits", error, "Recorded. Your tenant has been asked to confirm it.");
}
export async function settleDispute(f: FormData) {
  const { db } = await requireUser();
  const { error } = await db.rpc("settle_dispute", { deposit: Number(f.get("id")), verdict: text(f, "verdict") });
  done("/admin/deposits", error, "Decision sent to both people.");
}
export async function addShare(f: FormData) {
  const { db } = await requireUser();
  const { error } = await once(db, f, () => db.rpc("add_share", { agent: text(f, "agent"), listing: Number(f.get("listing")) || null, birr: birr(f, "amount"), reason: text(f, "reason") }));
  done("/admin/commissions", error, "Added. The agent has been told.");
}
export async function closeShare(f: FormData) {
  const { db } = await requireUser();
  const paid = f.get("paid") === "true";
  const { error } = await db.rpc("close_share", { share: Number(f.get("id")), paid, proof: text(f, "proof") });
  done("/admin/commissions", error, paid ? "Marked as paid." : "Cancelled.");
}
export async function addPromo(f: FormData) {
  const { db } = await requireUser();
  const starts = text(f, "starts"), ends = text(f, "ends");
  if (ends < starts) done("/admin/promos", { message: "The end date is before the start date." }, "");
  const { error } = await db.from("promos").insert({ title: text(f, "title"), body: text(f, "body"), link: text(f, "link"), image: text(f, "image"), starts, ends });
  const bad = error?.message.includes("promos_link_check") ? { message: "Use a page like /properties, or a full address starting with https://" } : error;
  done("/admin/promos", bad, "Banner saved.");
}
export async function deletePromo(f: FormData) {
  const { db } = await requireUser();
  const { data, error } = await db.from("promos").delete().eq("id", Number(f.get("id"))).select("image");
  const path = data?.[0]?.image.split("/photos/")[1];
  if (path) await db.storage.from("photos").remove([path]);
  done("/admin/promos", error, "Banner removed.");
}
