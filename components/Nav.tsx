"use client";
import { CircleUser, Heart, House, LayoutDashboard, LogOut, Menu, MessageCircle, Plus, Search, Shield } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { logOut } from "@/app/actions";

export function Header({ signedIn, admin }: { signedIn: boolean; admin: boolean }) {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  // Close the phone menu after moving to another page
  useEffect(() => { if (menu.current) menu.current.open = false; }, [path]);

  const links = [
    { href: "/", label: "Home", Icon: House },
    { href: "/saved", label: "Saved", Icon: Heart },
    { href: "/messages", label: "Messages", Icon: MessageCircle },
    ...(signedIn ? [{ href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard }] : []),
    ...(admin ? [{ href: "/admin", label: "Admin", Icon: Shield }] : []),
  ];
  const items = links.map(({ href, label, Icon }) => (
    <Link key={href} href={href} className={path === href ? "on" : ""} aria-current={path === href ? "page" : undefined}><Icon />{label}</Link>
  ));
  const account = signedIn ? (
    <form action={logOut}><button className="btn alt"><LogOut /> Log out</button></form>
  ) : (
    <><Link className="btn alt" href="/login">Log in</Link><Link className="btn" href="/signup">Sign up</Link></>
  );

  return (
    <header className="top">
      <Link className="logo" href="/"><i><House /></i><span>Rent<b>Space</b></span></Link>
      <nav className="links" aria-label="Menu">{items}</nav>
      <div className="actions">
        {account}
        <Link className="btn cta" href="/listings/new"><Plus /> List property</Link>
      </div>
      <details className="menu" ref={menu}>
        <summary aria-label="Open menu"><Menu /></summary>
        <div>
          <nav aria-label="Menu">{items}</nav>
          <Link className="btn cta" href="/listings/new"><Plus /> List property</Link>
          {account}
        </div>
      </details>
    </header>
  );
}

export function BottomBar({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const items = [
    { href: "/", label: "Home", Icon: House },
    { href: "/#results", label: "Search", Icon: Search },
    { href: "/saved", label: "Saved", Icon: Heart },
    { href: "/messages", label: "Messages", Icon: MessageCircle },
    { href: signedIn ? "/dashboard" : "/login", label: "Account", Icon: CircleUser },
  ];
  return (
    <nav className="bar" aria-label="Main">
      {items.map(({ href, label, Icon }) => <Link key={label} href={href} className={path === href ? "on" : ""}><Icon />{label}</Link>)}
    </nav>
  );
}
