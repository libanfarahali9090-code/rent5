import { House } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Flash from "@/components/Flash";
import { BottomBar, Header } from "@/components/Nav";
import Progress from "@/components/Progress";
import { getText } from "@/lib/locale";
import { settings } from "@/lib/settings";
import { isAdmin, session } from "@/lib/supabase-server";
import { CITIES } from "@/lib/types";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-ethiopic";
import "./globals.css";
import "./theme.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "RentSpace: property for rent in Ethiopia", template: "%s | RentSpace" },
  description: "Find rooms, apartments, houses and commercial space for rent across Ethiopia.",
};

export const viewport: Viewport = { themeColor: "#0B132B" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { user } = await session();
  const { t, locale } = await getText();
  const admin = await isAdmin();
  const site = await settings();
  return (
    <html lang={locale}>
      <body>
        <Suspense><Progress /></Suspense>
        {site.announcement_on !== "off" && <div className="announce">{site.announcement || t.announce}</div>}
        <Header signedIn={!!user} admin={admin} t={t} locale={locale} />
        <main><Suspense><Flash /></Suspense>{children}</main>
        <footer className="foot">
          <div className="cols">
            <div>
              <Link className="logo" href="/"><i><House /></i><span>Rent<b>Space</b></span></Link>
              <p>{t.footerText}</p>
            </div>
            <nav aria-label={t.explore}><h3>{t.explore}</h3>
              <Link href="/rooms">{t.rooms}</Link><Link href="/apartments">{t.apartments}</Link><Link href="/houses">{t.houses}</Link>
              <Link href="/shared-rooms">{t.sharedRooms}</Link><Link href="/studios">{t.studios}</Link><Link href="/commercial">{t.commercial}</Link>
            </nav>
            <nav aria-label={t.cities}><h3>{t.cities}</h3>
              {CITIES.slice(0, 5).map((c) => <Link key={c.slug} href={`/ethiopia/${c.slug}`}>{locale === "am" ? c.am : c.name}</Link>)}
            </nav>
            <nav aria-label={t.company}><h3>{t.company}</h3>
              <Link href="/about">{t.about}</Link><Link href="/how-it-works">{t.howNav}</Link><Link href="/contact">{t.contact}</Link>
            </nav>
            <nav aria-label={t.support}><h3>{t.support}</h3>
              <Link href="/help">{t.help}</Link><Link href="/faq">{t.faqNav}</Link><Link href="/safety">{t.safety}</Link>
              <Link href="/rental-guidelines">{t.guidelines}</Link><Link href="/privacy">{t.privacy}</Link><Link href="/terms">{t.terms}</Link>
            </nav>
          </div>
          <p className="copy">© {new Date().getFullYear()} RentSpace</p>
        </footer>
        <BottomBar signedIn={!!user} t={t} />
      </body>
    </html>
  );
}
