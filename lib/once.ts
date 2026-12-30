import type { SupabaseClient } from "@supabase/supabase-js";

type Result = { error: { message: string } | null };

/** Runs a write once per key. Until migration 0009 is run, it simply runs. */
export async function once<T extends Result>(db: SupabaseClient, f: FormData, run: () => PromiseLike<T>): Promise<T | { error: null; data: null }> {
  const k = String(f.get("once") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(k)) return run();
  const claim = await db.rpc("claim_key", { k });
  if (claim.data === false) return { error: null, data: null };
  const result = await run();
  if (result.error && claim.data === true) await db.rpc("release_key", { k });
  return result;
}
