"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { once } from "@/lib/once";
import { requireUser } from "@/lib/supabase-server";

// The database checks permission inside each function, so these only pass the request on
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
/** Goes back to an admin page, keeping its search, with a message */
function done(f: FormData, fallback: string, kind: "note" | "error", message: string): never {
  const from = text(f, "from");
  const url = new URL(from.startsWith("/admin/") ? from : fallback, "http://x");
  url.searchParams.delete("note"); url.searchParams.delete("error");
  url.searchParams.set(kind, message);
  redirect(url.pathname + url.search);
}

export async function saveSettings(f: FormData) {
  const { db } = await requireUser();
  const values = {
    announcement: text(f, "announcement"), announcement_on: f.has("announcement_on") ? "on" : "off",
    contact_email: text(f, "contact_email"), contact_phone: text(f, "contact_phone"),
  };
  if (values.contact_email && !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(values.contact_email)) done(f, "/admin/website", "error", "That email address is not valid.");
  if (values.contact_phone && !/^\+?[0-9 ]{7,20}$/.test(values.contact_phone)) done(f, "/admin/website", "error", "Write the phone number with digits, for example +251 911 000 000.");
  for (const [k, v] of Object.entries(values)) {
    const { data } = await db.from("site_settings").select("value").eq("key", k).maybeSingle();
    if (data?.value === v) continue;
    const { error } = await db.rpc("save_setting", { k, v });
    if (error) done(f, "/admin/website", "error", error.message);
  }
  revalidatePath("/", "layout");
  done(f, "/admin/website", "note", "Saved. The website shows the changes now.");
}
export async function announce(f: FormData) {
  const { db } = await requireUser();
  const { data, error } = await once(db, f, () => db.rpc("broadcast", { body: text(f, "body"), link: text(f, "link") || "/" }));
  if (error) done(f, "/admin/announce", "error", error.message);
  if (data === null) done(f, "/admin/announce", "note", "Already sent.");
  done(f, "/admin/announce", "note", `Sent to ${data} ${data === 1 ? "person" : "people"}.`);
}
export async function suspendUser(f: FormData) {
  const { db } = await requireUser();
  const block = f.get("block") === "true";
  const { error } = await db.rpc("suspend_user", { target: text(f, "id"), block, reason: text(f, "reason") });
  if (error) done(f, "/admin/users", "error", error.message);
  revalidatePath("/", "layout");
  done(f, "/admin/users", "note", block ? "User blocked. Their homes are now hidden." : "User unblocked. Their homes are back.");
}
export async function setRole(f: FormData) {
  const { db } = await requireUser();
  const give = f.get("give") === "true";
  const { error } = await db.rpc("set_role", { target: text(f, "id"), which: text(f, "role"), give });
  if (error) done(f, "/admin/users", "error", error.message);
  revalidatePath("/admin", "layout");
  done(f, "/admin/users", "note", give ? "Role added." : "Role removed.");
}
export async function setFeatured(f: FormData) {
  const { db } = await requireUser();
  const value = f.get("value") === "true";
  const { error } = await db.rpc("set_featured", { listing: Number(f.get("id")), value });
  if (error) done(f, "/admin/featured", "error", error.message);
  revalidatePath("/", "layout");
  done(f, "/admin/featured", "note", value ? "Added to the home page." : "Removed from the home page.");
}
export async function savePrices(f: FormData) {
  const { db } = await requireUser();
  for (const k of ["featured_price", "plan_price"]) {
    const v = text(f, k);
    if (v && !/^[1-9][0-9]{0,6}$/.test(v)) done(f, "/admin/payments", "error", "Write the price as a whole number of birr, for example 500.");
    const { error } = await db.rpc("save_setting", { k, v });
    if (error) done(f, "/admin/payments", "error", error.message);
  }
  revalidatePath("/", "layout");
  done(f, "/admin/payments", "note", "Prices saved.");
}
