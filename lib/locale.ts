import { cookies } from "next/headers";
import { DICT, type Locale } from "@/lib/i18n";

export async function getText() {
  const locale: Locale = (await cookies()).get("lang")?.value === "am" ? "am" : "en";
  return { locale, t: DICT[locale] };
}
