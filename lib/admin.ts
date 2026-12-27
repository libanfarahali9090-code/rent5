import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase-server";

/** Every admin page calls this. The database rules protect the data as well. */
export async function requireAdmin() {
  const s = await requireUser();
  if ((await s.db.rpc("is_admin")).data !== true) notFound();
  return s;
}
export const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" });

type Q = Record<string, string | undefined>;
export const SORTS: Record<string, [label: string, column: string, ascending: boolean]> = {
  new: ["Newest", "created_at", false], old: ["Oldest", "created_at", true],
  high: ["Rent: high to low", "price", false], low: ["Rent: low to high", "price", true],
};
export const clean = (s: string | undefined) => String(s ?? "").replace(/[^\p{L}\p{N} '-]/gu, "").trim().slice(0, 60);
/** Applies the property list's search and filters to a listings query */
export function filtered<T>(query: T, s: Q): T {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let f = query as any;
  const q = clean(s.q);
  if (q) f = f.or(`title.ilike.%${q}%,area.ilike.%${q}%`);
  if (s.type) f = f.eq("type", s.type);
  if (s.city) f = f.eq("city", s.city);
  if (s.status === "hidden") f = f.eq("blocked", true);
  else if (s.status) f = f.eq("status", s.status).eq("blocked", false);
  const [, column, ascending] = SORTS[s.sort ?? ""] ?? SORTS.new;
  return f.order(column, { ascending }).order("id", { ascending: false });
}
export { csvCell } from "@/lib/csv";
