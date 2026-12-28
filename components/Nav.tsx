"use client";
import { CircleUser, Heart, House, LayoutDashboard, LogOut, Menu, MessageCircle, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { logOut, setLanguage } from "@/app/actions";
import type { Locale, Text } from "@/lib/i18n";

function Language({ locale, t }: { locale: Locale; t: Text }) {
  return (
    <form action={setLanguage}>
      <input type="hidden" name="lang" value={locale === "am" ? "en" : "am"} />
      <button className="lang">{t.other}</button>
    </form>
  );
}

export function Header({ signedIn, admin, t, locale }: { signedIn: boolean; admin: boolean; t: Text; locale: Locale }) {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  // Close the phone menu after moving to another page
  useEffect(() => { if (menu.current) menu.current.open = false; }, [path]);

  const item = (href: string, label: string, icon?: React.ReactNode) => (
    <Link key={href} href={href} className={path === href ? "on" : ""} aria-current={path === href ? "page" : undefined}>{icon}{label}</Link>
  );
  const browse = [
    item("/properties", t.explore), item("/rooms", t.rooms), item("/apartments", t.apartments),
    item("/houses", t.houses), item("/commercial", t.commercial),
  ];
  const home = admin ? "/admin" : "/dashboard";
  const mine = signedIn ? [
    item("/saved", t.saved, <Heart />), item("/messages", t.messages, <MessageCircle />),
    item(home, t.dashboard, <LayoutDashboard />),
  ] : [];
  const account = signedIn ? (
    <form action={logOut}><button className="btn alt"><LogOut /> {t.logout}</button></form>
  ) : (
    <><Link className="btn alt" href="/login">{t.login}</Link><Link className="btn alt" href="/signup">{t.signup}</Link></>
  );

  return (
    <header className="top">
      <Link className="logo" href="/"><i><House /></i><span>Rent<b>Space</b></span></Link>
      <nav className="links" aria-label={t.menu}>{browse}</nav>
      <div className="actions">
        <Language locale={locale} t={t} />
        {signedIn ? <Link className="btn alt" href={home}><CircleUser /> {t.dashboard}</Link> : account}
        <Link className="btn" href="/listings/new"><Plus /> {t.list}</Link>
      </div>
      <details className="menu" ref={menu}>
        <summary aria-label={t.menu}><Menu /></summary>
        <div>
          <nav aria-label={t.menu}>{browse}{mine}</nav>
          <Link className="btn" href="/listings/new"><Plus /> {t.list}</Link>
          {account}
          <Language locale={locale} t={t} />
        </div>
      </details>
    </header>
  );
}

export function BottomBar({ signedIn, t }: { signedIn: boolean; t: Text }) {
  const path = usePathname();
  const items = [
    { href: "/", label: t.home, Icon: House },
    { href: "/properties", label: t.search, Icon: Search },
    { href: "/saved", label: t.saved, Icon: Heart },
    { href: "/messages", label: t.messages, Icon: MessageCircle },
    { href: signedIn ? "/dashboard" : "/login", label: t.account, Icon: CircleUser },
  ];
  if (path.startsWith("/admin")) return null;
  return (
    <nav className="bar" aria-label={t.menu}>
      {items.map(({ href, label, Icon }) => <Link key={href} href={href} className={path === href ? "on" : ""}><Icon />{label}</Link>)}
    </nav>
  );
}
