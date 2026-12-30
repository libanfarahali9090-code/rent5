"use client";
import { BedDouble, Building2, ChevronRight, CircleHelp, CircleUser, Compass, Heart, House, LayoutDashboard, LogIn, LogOut, Mail, Menu, MessageCircle, Plus, Search, ShieldCheck, Sofa, Store, UserPlus, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { logOut, setLanguage } from "@/app/actions";
import BrowseMenu from "@/components/BrowseMenu";
import CommandMenu from "@/components/CommandMenu";
import InstallApp from "@/components/InstallApp";
import { closeOnBack, useSwipeClose } from "@/lib/overlay";
import { CITIES } from "@/lib/types";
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
  const drawer = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const close = useCallback(() => { if (menu.current) menu.current.open = false; }, []);
  useSwipeClose(drawer, "left", close);
  // Close the menu after moving to another page
  useEffect(close, [path, close]);
  useEffect(() => () => stop.current(), []);
  // Escape and Android's back gesture close the open menu
  const toggled = () => { stop.current(); stop.current = menu.current?.open ? closeOnBack(close) : () => {}; };

  const item = (href: string, label: string, Icon: typeof House, arrow = false) => (
    <Link key={href} href={href} onClick={close} className={path === href ? "on" : ""} aria-current={path === href ? "page" : undefined}>
      <i><Icon /></i><span>{label}</span>{arrow && <ChevronRight className="go" />}
    </Link>
  );
  const BROWSE = [["/properties", t.explore, Compass], ["/rooms", t.rooms, BedDouble], ["/apartments", t.apartments, Building2],
    ["/houses", t.houses, House], ["/commercial", t.commercial, Store]] as const;
  const CATEGORIES = [...BROWSE.slice(1, 4), ["/shared-rooms", t.sharedRooms, Users], ["/studios", t.studios, Sofa], BROWSE[4]] as const;
  const home = admin ? "/admin" : "/dashboard";

  return (
    <header className="top">
      <Link className="logo" href="/"><i><House /></i><span>Rent<b>Space</b></span></Link>
      <div className="links">
        <BrowseMenu label={t.explore} all={t.explore} cities={CITIES.map((c) => ({ name: c.name, label: locale === "am" ? c.am : c.name }))}
          kinds={[["Room", t.rooms, "/rooms"], ["Apartment", t.apartments, "/apartments"], ["House", t.houses, "/houses"], ["Shared room", t.sharedRooms, "/shared-rooms"], ["Studio", t.studios, "/studios"], ["Commercial", t.commercial, "/commercial"]].map(([type, label, href]) => ({ type, label, href }))} />
        <nav aria-label={t.menu}>{BROWSE.slice(1).map(([href, label, Icon]) => item(href, label, Icon))}</nav>
      </div>
      <CommandMenu label={t.search} searchFor={t.search} items={[
        { label: t.explore, href: "/properties" }, ...CATEGORIES.map(([href, label]) => ({ label, href })),
        ...CITIES.map((c) => ({ label: locale === "am" ? c.am : c.name, href: `/ethiopia/${c.slug}` })),
        { label: t.list, href: "/listings/new" }, { label: t.saved, href: "/saved" }, { label: t.messages, href: "/messages" },
        { label: t.dashboard, href: home }, { label: t.help, href: "/help" }, { label: t.contact, href: "/contact" }, { label: t.safety, href: "/safety" },
      ]} />
      <div className="actions">
        <Language locale={locale} t={t} />
        {signedIn ? <Link className="btn alt" href={home}><CircleUser /> {t.dashboard}</Link>
          : <><Link className="btn alt" href="/login">{t.login}</Link><Link className="btn alt" href="/signup">{t.signup}</Link></>}
        <Link className="btn gold" href="/listings/new"><Plus /> {t.list}</Link>
      </div>
      <details className="menu" ref={menu} onToggle={toggled}>
        <summary aria-label={t.menu}><Menu /></summary>
        <button type="button" className="shade" onClick={close} aria-label="Close menu" tabIndex={-1} />
        <div className="drawer" ref={drawer}>
          <div className="dhead">
            <span className="logo"><i><House /></i><span>Rent<b>Space</b></span></span>
            <button type="button" onClick={close} aria-label="Close menu"><X /></button>
          </div>
          <nav className="list" aria-label={t.explore}>{item("/properties", t.explore, Compass, true)}</nav>
          <nav className="tiles" aria-label={t.categories}>{CATEGORIES.map(([href, label, Icon]) => item(href, label, Icon))}</nav>
          <h3>{t.account}</h3>
          {signedIn ? (
            <nav className="list" aria-label={t.account}>
              {item("/saved", t.saved, Heart, true)}
              {item("/messages", t.messages, MessageCircle, true)}
              {item(home, t.dashboard, LayoutDashboard, true)}
            </nav>
          ) : (
            <nav className="list" aria-label={t.account}>
              {item("/login", t.login, LogIn, true)}
              {item("/signup", t.signup, UserPlus, true)}
            </nav>
          )}
          <h3>{t.support}</h3>
          <nav className="list" aria-label={t.support}>
            {item("/contact", t.contact, Mail, true)}
            {item("/help", t.help, CircleHelp, true)}
            {item("/safety", t.safety, ShieldCheck, true)}
          </nav>
          <div className="dfoot">
            <Link className="btn gold" href="/listings/new" onClick={close}><Plus /> {t.list}</Link>
            <InstallApp className="btn alt" />
            <div>
              <Language locale={locale} t={t} />
              {signedIn && <form action={logOut}><button className="lang"><LogOut /> {t.logout}</button></form>}
            </div>
          </div>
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
