import Editor from "@/components/Editor";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "List your property" };
export default async function Page() {
  const { user } = await requireUser();
  return <Editor userId={user.id} />;
}
