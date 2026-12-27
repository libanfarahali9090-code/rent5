import Editor from "@/components/Editor";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "List your property" };
export default async function Page() {
  const { db, user } = await requireUser();
  const { data: places } = await db.from("locations").select("city,area").eq("active", true).order("area");
  return <Editor userId={user.id} places={places ?? []} />;
}
