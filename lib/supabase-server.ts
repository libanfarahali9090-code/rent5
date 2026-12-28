import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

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
export const session = cache(async () => {
  const db = await server();
  const { data } = await db.auth.getUser();
  return { db, user: data.user };
});
/** Asked once per page, however many parts of the page need it */
export const isAdmin = cache(async () => {
  const { db, user } = await session();
  return !!user && (await db.rpc("is_admin")).data === true;
});
export async function requireUser() {
  const s = await session();
  if (!s.user) redirect("/login");
  return { db: s.db, user: s.user };
}
