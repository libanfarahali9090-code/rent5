import { notFound } from "next/navigation";
import Editor from "@/components/Editor";
import { requireUser } from "@/lib/supabase-server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { db, user } = await requireUser();
  const { data } = await db.from("listings").select("*").eq("id", Number((await params).id) || 0).eq("owner_id", user.id).maybeSingle();
  if (!data) notFound();
  const { data: places } = await db.from("locations").select("city,area").eq("active", true).order("area");
  return <Editor listing={data} userId={user.id} places={places ?? []} />;
}
