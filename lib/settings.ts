import { cache } from "react";
import { server } from "@/lib/supabase-server";

export type Settings = Partial<Record<"announcement" | "announcement_on" | "contact_email" | "contact_phone" | "featured_price" | "plan_price", string>>;

/** Website settings saved by an administrator. Empty until migration 0005 has been run. */
export const settings = cache(async (): Promise<Settings> => {
  const { data } = await (await server()).from("site_settings").select("key,value");
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
});
export const contactEmail = (s: Settings) => s.contact_email || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
export const contactPhone = (s: Settings) => s.contact_phone || process.env.NEXT_PUBLIC_CONTACT_PHONE;
