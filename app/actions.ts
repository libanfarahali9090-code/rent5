"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, server } from "@/lib/supabase-server";
import { cleanDetails } from "@/lib/fields";
import { once } from "@/lib/once";
import { AMENITIES, BOOKING_ENABLED, CITIES, TYPES } from "@/lib/types";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (path: string, error: string): never => redirect(`${path}?error=${encodeURIComponent(error)}`);
const note = (path: string, msg: string): never => redirect(`${path}?note=${encodeURIComponent(msg)}`);
// Plain wording for the sign-in errors people actually meet
const friendly = (m: string) =>
  /invalid login credentials/i.test(m) ? "Wrong email or password."
  : /email not confirmed/i.test(m) ? "Confirm your email first: open the link we sent you."
  : /already registered/i.test(m) ? "That email already has an account. Log in instead."
  : /rate limit|only request this after|security purposes/i.test(m) ? "Too many attempts. Please wait a while and try again."
  : /error sending|not authorized/i.test(m) ? "We could not send the email. Please try again later."
  : m;
const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function signUp(f: FormData) {
  const db = await server();
  const password = text(f, "password");
  if (password.length < 8) back("/signup", "Use at least 8 characters.");
  const { data, error } = await db.auth.signUp({ email: text(f, "email"), password,
    options: { data: { name: text(f, "name") }, emailRedirectTo: `${site()}/auth/confirm` } });
  if (error) back("/signup", friendly(error.message));
  if (!data.session) note("/login", "Check your email to confirm your account.");
  redirect("/");
}
export async function logIn(f: FormData) {
  const db = await server();
  const { error } = await db.auth.signInWithPassword({ email: text(f, "email"), password: text(f, "password") });
  if (error) back("/login", friendly(error.message));
  redirect((await db.rpc("is_admin")).data === true ? "/admin" : "/dashboard");
}
export async function logOut() {
  const db = await server();
  await db.auth.signOut();
  redirect("/");
}
export async function forgot(f: FormData) {
  const db = await server();
  const { error } = await db.auth.resetPasswordForEmail(text(f, "email"), { redirectTo: `${site()}/auth/confirm?next=/reset` });
  if (error) back("/forgot", friendly(error.message));
  note("/forgot", "If that account exists, a reset link is on its way.");
}
export async function resetPassword(f: FormData) {
  const { db } = await requireUser();
  const { error } = await db.auth.updateUser({ password: text(f, "password") });
  if (error) back("/reset", friendly(error.message));
  note("/dashboard", "Password changed.");
}

export async function toggleFavorite(f: FormData) {
  const { db, user } = await requireUser();
  const listing_id = Number(f.get("id"));
  if (f.get("saved") === "1") await db.from("favorites").delete().eq("listing_id", listing_id).eq("user_id", user.id);
  else await db.from("favorites").insert({ listing_id });
  revalidatePath("/", "layout");
}

export async function requestBooking(f: FormData) {
  const { db } = await requireUser();
  const listing_id = Number(f.get("listing_id"));
  const page = `/listings/${listing_id}`;
  if (!BOOKING_ENABLED) back(page, "Online booking is not open yet. Please message the landlord.");
  const move_in = text(f, "move_in"), move_out = text(f, "move_out");
  const limit = new Date(move_in); limit.setUTCFullYear(limit.getUTCFullYear() + 1);
  if (!((Date.parse(move_out) - Date.parse(move_in)) / 864e5 > 31) || new Date(move_out) > limit)
    back(page, "A temporary let must be over 31 days and at most 12 months.");
  const { error } = await db.from("bookings").insert({ listing_id, move_in, move_out, reason: text(f, "reason") });
  if (error) back(page, error.message);
  note("/dashboard", "Request sent.");
}
export async function setBooking(f: FormData) {
  const { db } = await requireUser();
  const { error } = await db.rpc("set_booking", { booking: Number(f.get("id")), new_status: text(f, "status") });
  if (error) back("/dashboard", error.message);
  revalidatePath("/dashboard");
}
export async function sendMessage(f: FormData) {
  const { db } = await requireUser();
  const listing_id = Number(f.get("listing_id")), renter_id = text(f, "renter_id");
  const thread = `/messages/${listing_id}/${encodeURIComponent(renter_id)}`;
  const { error } = await once(db, f, () => db.from("messages").insert({ listing_id, renter_id, body: text(f, "body") }));
  if (error) back(thread, error.message);
  revalidatePath(thread);
  redirect(thread);
}
export async function report(f: FormData) {
  const { db } = await requireUser();
  const listing_id = Number(f.get("listing_id"));
  const { error } = await db.from("reports").insert({ listing_id, reason: text(f, "reason") });
  if (error) back(`/listings/${listing_id}`, error.message);
  note(`/listings/${listing_id}`, "Thank you. We will review it.");
}
export async function setBlocked(f: FormData) {
  const { db } = await requireUser();
  const { error } = await db.rpc("set_blocked", { listing: Number(f.get("id")), value: f.get("value") === "true" });
  if (error) back("/admin/properties", error.message);
  revalidatePath("/", "layout");
}
export async function setBlockedMany(f: FormData) {
  const { db } = await requireUser();
  const value = f.get("value") === "true";
  // The database checks permission for each one
  for (const id of f.getAll("id").slice(0, 100).map(Number)) {
    const { error } = await db.rpc("set_blocked", { listing: id, value });
    if (error) back("/admin/properties", error.message);
  }
  revalidatePath("/", "layout");
}

export async function dismissReports(f: FormData) {
  const { db } = await requireUser();
  // Row rules let only admins delete; no deleted rows means it did not happen
  const { data, error } = await db.from("reports").delete().eq("listing_id", Number(f.get("id"))).select("id");
  if (error || !data?.length) back("/admin/reports", error?.message ?? "Nothing was dismissed. Refresh and try again.");
  revalidatePath("/admin", "layout");
}

const photoPrefix = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/`;
const paths = (urls: string[]) => urls.filter((u) => u.startsWith(photoPrefix())).map((u) => u.slice(photoPrefix().length));

/** Returns an error message, or redirects to the saved listing */
export async function saveListing(id: number | null, f: FormData, photos: string[]): Promise<string> {
  const { db, user } = await requireUser();
  const num = (k: string) => Number(f.get(k));
  const type = text(f, "type");
  if (!TYPES.includes(type as (typeof TYPES)[number])) return "Choose a property type.";
  if (photos.some((p) => !p.startsWith(`${photoPrefix()}${user.id}/`))) return "Invalid photo address.";
  const city = CITIES.find((c) => c.name === text(f, "city"))?.name;
  if (!city) return "Choose a city.";
  const row = {
    title: text(f, "title"), type, city, area: text(f, "area"), price: num("price"), beds: num("beds"),
    baths: num("baths"), size: num("size"), description: text(f, "description"),
    amenities: f.getAll("amenities").map(String).filter((a) => (AMENITIES as readonly string[]).includes(a)),
    reference_index: text(f, "reference_index"), registry_number: text(f, "registry_number"),
    lat: f.get("lat") ? num("lat") : null, lng: f.get("lng") ? num("lng") : null,
    details: cleanDetails(type, (k) => text(f, k)), ...(photos.length ? { photos } : {}),
  };
  // A live listing keeps its status unless the database decides the edit needs a new review
  const current = id ? (await db.from("listings").select("status").eq("id", id).single()).data?.status : "draft";
  const status = !["draft", "rejected", "archived"].includes(current) ? {}
    : { status: text(f, "intent") === "draft" ? "draft" : "pending" };
  let old: string[] = [];
  if (id && photos.length) old = (await db.from("listings").select("photos").eq("id", id).single()).data?.photos ?? [];
  // Only false once migration 0007 is run, a plan price is set and this person has no plan
  if (!id && (await db.rpc("plan_ok")).data === false) return "You need a listing plan to add a property. Open Payments in your account menu.";
  const query = id ? db.from("listings").update({ ...row, ...status }).eq("id", id) : db.from("listings").insert({ ...row, ...status });
  const { data, error } = await query.select("id").single();
  if (error) return error.message;
  if (paths(old).length) await db.storage.from("photos").remove(paths(old));
  revalidatePath("/", "layout");
  redirect(`/listings/${data.id}`);
}
export async function deleteListing(f: FormData) {
  const { db } = await requireUser();
  const id = Number(f.get("id"));
  const { data } = await db.from("listings").select("photos").eq("id", id).single();
  const { error } = await db.from("listings").delete().eq("id", id);
  if (error) back(`/listings/${id}`, "This listing has booking history. Archive it from your dashboard instead.");
  const gone = paths(data?.photos ?? []);
  if (gone.length) await db.storage.from("photos").remove(gone);
  note("/dashboard", "Listing deleted.");
}

export async function setStatus(f: FormData) {
  const { db, user } = await requireUser();
  const { error } = await db.from("listings").update({ status: text(f, "status") })
    .eq("id", Number(f.get("id"))).eq("owner_id", user.id).select("id").single();
  if (error) back("/dashboard", error.message);
  revalidatePath("/", "layout");
}
export async function reviewListing(f: FormData) {
  const { db } = await requireUser();
  const { error } = await db.rpc("review_listing", { listing: Number(f.get("id")), approve: f.get("decision") === "approve",
    reason: text(f, "reason"), seen: text(f, "seen") });
  if (error) back("/admin/approvals", error.message);
  revalidatePath("/", "layout");
  note("/admin/approvals", f.get("decision") === "approve" ? "Listing approved. It is now live." : "Listing rejected. The owner has been notified.");
}
export async function saveLocation(f: FormData) {
  const { db } = await requireUser();
  const id = Number(f.get("id"));
  const city = CITIES.find((c) => c.name === text(f, "city"))?.name, area = text(f, "area");
  const { error } = id
    ? await db.from("locations").update(f.has("active") ? { active: f.get("active") === "true" } : { area }).eq("id", id).select("id").single()
    : await db.from("locations").insert({ city, area });
  if (error) back("/admin/locations", /duplicate/i.test(error.message) ? "That neighbourhood is already listed." : error.message);
  revalidatePath("/admin/locations");
}

export async function markRead() {
  const { db, user } = await requireUser();
  await db.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  revalidatePath("/notifications");
}

export async function setLanguage(f: FormData) {
  const { cookies } = await import("next/headers");
  (await cookies()).set("lang", text(f, "lang") === "am" ? "am" : "en", { maxAge: 31536000, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
}
