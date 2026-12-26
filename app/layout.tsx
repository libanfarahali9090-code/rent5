import { House } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logOut } from "@/app/actions";
import Flash from "@/components/Flash";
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
        <header>
          <Link className="logo" href="/"><House /> Rent<b>Space</b></Link>
          <nav>
            {user ? (
              <>
                <Link href="/saved">Saved</Link><Link href="/messages">Messages</Link><Link href="/dashboard">Dashboard</Link>
                {admin && <Link href="/admin">Admin</Link>}
                <Link className="btn" href="/listings/new">List property</Link>
                <form action={logOut}><button className="btn alt">Log out</button></form>
              </>
            ) : (
              <><Link href="/login">Log in</Link><Link className="btn" href="/signup">Sign up</Link></>
            )}
          </nav>
        </header>
        <main><Suspense><Flash /></Suspense>{children}</main>
        <nav className="bar" aria-label="Main">
          <Link href="/">Home</Link><Link href="/#results">Search</Link><Link href="/saved">Saved</Link>
          <Link href="/messages">Messages</Link><Link href={user ? "/dashboard" : "/login"}>Account</Link>
        </nav>
        <footer><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></footer>
      </body>
    </html>
  );
}
