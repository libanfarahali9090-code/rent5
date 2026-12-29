import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Full database access. Only for confirming payments; the key must never reach the browser. */
export const service = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
