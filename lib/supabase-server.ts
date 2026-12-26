import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function server() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        // Server Components cannot write cookies; proxy.ts refreshes them
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
      },
    },
  });
}
/** The signed-in user (verified with Supabase), or null */
export async function session() {
  const db = await server();
  const { data } = await db.auth.getUser();
  return { db, user: data.user };
}
export async function requireUser() {
  const s = await session();
  if (!s.user) redirect("/login");
  return { db: s.db, user: s.user };
}
