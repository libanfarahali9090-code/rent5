import { House } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Flash from "@/components/Flash";
import { BottomBar, Header } from "@/components/Nav";
import { session } from "@/lib/supabase-server";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RentSpace: rentals in Valencia", template: "%s | RentSpace" },
  description: "Find monthly rentals in Valencia. Rooms, studios, apartments and houses.",
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { db, user } = await session();
  const admin = user ? (await db.from("profiles").select("is_admin").eq("id", user.id).maybeSingle()).data?.is_admin : false;
  return (
    <html lang="en">
      <body>
        <Header signedIn={!!user} admin={!!admin} />
        <main><Suspense><Flash /></Suspense>{children}</main>
        <footer className="foot">
          <div className="cols">
            <div>
              <Link className="logo" href="/"><i><House /></i><span>Rent<b>Space</b></span></Link>
              <p>Monthly rentals in Valencia: rooms, studios, apartments and houses.</p>
            </div>
            <nav aria-label="Explore"><h3>Explore</h3>
              <Link href="/?type=Room#results">Rooms</Link><Link href="/?type=Apartment#results">Apartments</Link>
              <Link href="/?type=House#results">Houses</Link><Link href="/?type=Studio#results">Studios</Link>
            </nav>
            <nav aria-label="Your account"><h3>Your account</h3>
              <Link href={user ? "/dashboard" : "/login"}>{user ? "Dashboard" : "Log in"}</Link>
              <Link href="/listings/new">List property</Link><Link href="/saved">Saved homes</Link><Link href="/messages">Messages</Link>
            </nav>
            <nav aria-label="Legal"><h3>Legal</h3><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
          </div>
          <p className="copy">© {new Date().getFullYear()} RentSpace</p>
        </footer>
        <BottomBar signedIn={!!user} />
      </body>
    </html>
  );
}
