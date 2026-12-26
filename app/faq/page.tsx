import Faq from "@/components/Faq";
import Info from "@/components/Info";
import { getText } from "@/lib/locale";

export const metadata = { title: "Frequently asked questions", alternates: { canonical: "/faq" } };
export default async function Page() {
  const { t } = await getText();
  return <Info title={t.faq}><Faq t={t} /></Info>;
}
