import { BedDouble, Building2, House, Sofa, Store, Users } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense, ViewTransition } from "react";
import Flash from "@/components/Flash";
import Fresh from "@/components/Fresh";
import Toaster from "@/components/Toaster";
import { BottomBar, Header } from "@/components/Nav";
import Progress from "@/components/Progress";
import { getText } from "@/lib/locale";
import { settings } from "@/lib/settings";
import { isAdmin, session } from "@/lib/supabase-server";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-ethiopic";
import "./globals.css";
import "./theme.css";
import "./ui.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "RentSpace: property for rent in Ethiopia", template: "%s | RentSpace" },
  description: "Find rooms, apartments, houses and commercial space for rent across Ethiopia.",
};

export const viewport: Viewport = { themeColor: "#0B132B", viewportFit: "cover" };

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
        <main><Suspense><Flash /></Suspense><ViewTransition>{children}</ViewTransition></main>
        <footer className="foot">
          <Link className="logo" href="/"><i><House /></i><span>Rent<b>Space</b></span></Link>
          <p>{t.footerText}</p>
          <nav className="fcats" aria-label={t.categories}>
            {([["/rooms", t.rooms, BedDouble], ["/apartments", t.apartments, Building2], ["/houses", t.houses, House],
              ["/shared-rooms", t.sharedRooms, Users], ["/studios", t.studios, Sofa], ["/commercial", t.commercial, Store]] as const)
              .map(([href, label, Icon]) => <Link key={href} href={href}><Icon />{label}</Link>)}
          </nav>
          <nav className="flinks" aria-label={t.company}>
            <Link href="/about">{t.about}</Link><Link href="/how-it-works">{t.howNav}</Link><Link href="/contact">{t.contact}</Link>
            <Link href="/help">{t.help}</Link><Link href="/safety">{t.safety}</Link>
          </nav>
          <div className="copy">
            <span>© {new Date().getFullYear()} RentSpace</span>
            <Link href="/faq">{t.faqNav}</Link><Link href="/rental-guidelines">{t.guidelines}</Link>
            <Link href="/privacy">{t.privacy}</Link><Link href="/terms">{t.terms}</Link>
          </div>
        </footer>
        <BottomBar signedIn={!!user} t={t} />
        <Toaster />
        <Fresh />
      </body>
    </html>
  );
}
