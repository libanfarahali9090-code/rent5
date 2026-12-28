"use client";
import { BadgeCheck, CircleDollarSign, Headset, Bell, Building2, ChevronDown, ChevronsLeft, ChevronsRight, CircleUser, Clock, ExternalLink, Flag, Globe, LayoutDashboard, LogOut, Menu, PanelLeft, Search, ShieldCheck, Users, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { logOut } from "@/app/actions";
import InstallApp from "@/components/InstallApp";

// An item without an address is planned but not built, and is shown as such
type Item = [label: string, href?: string];
type Group = { name: string; icon: LucideIcon; items: Item[] };
const MINE: Group = { name: "My account", icon: CircleUser, items: [["Summary", "/dashboard"], ["My listings", "/dashboard#listings"], ["Add a property", "/listings/new"], ["Saved homes", "/saved"], ["Messages", "/messages"], ["Notifications", "/notifications"], ["Password", "/reset"], ["Help requests", "/support"], ["Verify identity", "/verify"]] };
const ADMIN: Group[] = [
  { name: "Overview", icon: LayoutDashboard, items: [["Overview", "/admin"], ["Analytics & reports", "/admin/analytics"]] },
  { name: "Properties", icon: Building2, items: [["Properties", "/admin/properties"], ["Property approvals", "/admin/approvals"], ["Featured listings", "/admin/featured"], ["Categories & locations", "/admin/locations"]] },
  { name: "People", icon: Users, items: [["All users", "/admin/users"], ["Landlords", "/admin/users?role=landlord"], ["Tenants", "/admin/users?role=tenant"], ["Agencies", "/admin/users?role=agency"]] },
  { name: "Trust & safety", icon: Flag, items: [["Listing reports", "/admin/reports"], ["Identity verification", "/admin/verification"], ["Reviews & ratings", "/admin/reviews"]] },
  { name: "Rentals", icon: BadgeCheck, items: [["Bookings", "/admin/bookings"], ["Availability", "/admin/availability"], ["Enquiries & messages", "/admin/enquiries"]] },
  { name: "Support", icon: Headset, items: [["Customer support", "/admin/support"], ["Disputes & complaints", "/admin/support?kind=complaint"]] },
  { name: "Finance", icon: CircleDollarSign, items: [["Payments setup", "/admin/payments"]] },
  { name: "Website", icon: Globe, items: [["Website settings", "/admin/website"], ["Announcements", "/admin/announce"]] },
  { name: "Team", icon: ShieldCheck, items: [["Staff & roles", "/admin/users?role=admin"], ["Activity log", "/admin/logs"], ["System settings", "/admin/settings"]] },
];
const LATER: Group = { name: "Needs payments", icon: Clock, items: ["Transactions", "Deposits & refunds", "Commissions & payouts", "Marketing & promotions", "Subscriptions"].map((label) => [label]) };

export default function ControlShell({ name, admin, badges, children }: { name: string; admin: boolean; badges: Record<string, number>; children: React.ReactNode }) {
  const groups = admin ? [...ADMIN, MINE, LATER] : [MINE];
  const path = usePathname(), params = useSearchParams(), role = params.get("role"), kind = params.get("kind");
  const here = path + (role ? `?role=${role}` : kind ? `?kind=${kind}` : "");
  const title = groups.flatMap((g) => g.items).find(([, href]) => href === here)?.[0] ?? (path.startsWith("/listings") ? "Properties" : "Control centre");
  const alerts = badges["/notifications"] ?? 0;
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => { try { setNarrow(localStorage.getItem("adm-narrow") === "1"); } catch {} }, []);
  useEffect(() => setOpen(false), [here]);
  const collapse = () => { setNarrow(!narrow); try { localStorage.setItem("adm-narrow", narrow ? "0" : "1"); } catch {} };

  return (
    <div className={`adm${admin ? " boss" : ""}${narrow ? " narrow" : ""}${open ? " open" : ""}`}>
      {!admin && <button className="amenu" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Menu /><span>{title}</span><small>Menu</small>
      </button>}
      {open && <button className="ashade" onClick={() => setOpen(false)} aria-label="Close menu" />}
      <aside className="aside">
        <div className="abrand">
          <i aria-hidden="true">{admin ? <Building2 /> : name.slice(0, 1).toUpperCase()}</i>
          <span><b>{admin ? "RentSpace" : name}</b><small>{admin ? "Management system" : "Member"}</small></span>
          <button className="aclose" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
        </div>
        <nav aria-label="Control centre">
          {groups.map((g) => {
            const active = g.items.some(([, href]) => href === here);
            const shown = active || !admin;
            const total = g.items.reduce((n, [, href]) => n + (badges[href ?? ""] ?? 0), 0);
            return (
              <details key={g.name} name="adm" open={shown || undefined} className={active ? "on" : ""}>
                <summary title={g.name} onClick={() => { if (narrow) collapse(); }}><i><g.icon /></i><span>{g.name}</span>{total > 0 && <em>{total}</em>}<ChevronDown className="chev" /></summary>
                <ul>
                  {g.items.map(([label, href]) => (
                    <li key={label}>
                      {href ? <Link href={href} aria-current={href === here ? "page" : undefined}>{label}{badges[href] > 0 && <em>{badges[href]}</em>}</Link>
                        : <span className="soon">{label}<small>Not yet</small></span>}
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </nav>
        <Link className="aback" href="/"><ExternalLink /><span>View website</span></Link>
        <InstallApp className="aout" />
        <form action={logOut}><button className="aout"><LogOut /><span>Log out</span></button></form>
        <button className="acollapse" onClick={collapse} aria-label={narrow ? "Expand menu" : "Collapse menu"}>{narrow ? <ChevronsRight /> : <><ChevronsLeft /> <span>Collapse</span></>}</button>
      </aside>
      <div className="amain">
        {admin && (
          <div className="atop">
            <button className="atoggle" onClick={() => (matchMedia("(max-width: 900px)").matches ? setOpen(true) : collapse())} aria-label="Toggle menu"><PanelLeft /></button>
            <p>{title}</p>
            <form className="asearch" action="/admin/properties" role="search"><Search /><input name="q" placeholder="Search properties…" aria-label="Search properties" /></form>
            <Link className="abell" href="/notifications" aria-label={`Notifications, ${alerts} unread`}><Bell />{alerts > 0 && <em>{alerts}</em>}</Link>
            <span className="awho"><i aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i><span><b>{name}</b><small>Administrator</small></span></span>
          </div>
        )}
        {admin ? <div className="apage">{children}</div> : children}
      </div>
    </div>
  );
}
