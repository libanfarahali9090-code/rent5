import { csvCell, filtered } from "@/lib/admin";
import { session } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const { db, user } = await session();
  if (!user || (await db.rpc("is_admin")).data !== true) return new Response("Not found", { status: 404 });
  const s = Object.fromEntries(new URL(request.url).searchParams);
  const { data, error } = await filtered(db.from("listings").select("id,title,type,city,area,price,status,blocked,created_at, profiles!listings_owner_id_fkey(name)"), s).limit(1000);
  if (error) return new Response("Export failed", { status: 500 });
  const head = ["ID", "Title", "Category", "City", "Area", "Monthly rent (ETB)", "Status", "Hidden", "Landlord", "Added"];
  const rows = (data as unknown as (Record<string, unknown> & { blocked: boolean; profiles: { name: string } | null })[]).map((l) =>
    [l.id, l.title, l.type, l.city, l.area, l.price, l.status, l.blocked ? "yes" : "no", l.profiles?.name, l.created_at].map(csvCell).join(","));
  return new Response("\uFEFF" + [head.map(csvCell).join(","), ...rows].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="rentspace-properties.csv"', "Cache-Control": "no-store" },
  });
}
