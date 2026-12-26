import type { MetadataRoute } from "next";
import { server } from "@/lib/supabase-server";
import { CATEGORIES, CITIES } from "@/lib/types";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await (await server()).from("listings").select("id").eq("published", true).eq("blocked", false).limit(5000);
  const pages = ["", "/properties", "/about", "/how-it-works", "/contact", "/help", "/faq", "/safety", "/rental-guidelines", "/privacy", "/terms",
    ...CATEGORIES.map((c) => `/${c.slug}`), ...CITIES.map((c) => `/ethiopia/${c.slug}`), ...(data ?? []).map((l) => `/listings/${l.id}`)];
  return pages.map((p) => ({ url: site + p }));
}
