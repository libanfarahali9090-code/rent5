"use client";
import { BadgeCheck, CircleUser, ExternalLink, Building2, ChevronDown, X, ChevronsLeft, ChevronsRight, CircleDollarSign, Flag, Globe, Headset, LayoutDashboard, LogOut, Menu, Settings, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { logOut } from "@/app/actions";

// An item without an address is planned but not built, and is shown as such
type Item = [label: string, href?: string];
type Group = { name: string; icon: LucideIcon; items: Item[] };
const MINE: Group = { name: "My account", icon: CircleUser, items: [["Summary", "/dashboard"], ["My listings", "/dashboard#listings"], ["Add a property", "/listings/new"], ["Saved homes", "/saved"], ["Messages", "/messages"], ["Notifications", "/notifications"], ["Password", "/reset"], ["Help requests", "/support"], ["Verify identity", "/verify"]] };
const ADMIN: Group[] = [
  { name: "Overview", icon: LayoutDashboard, items: [["Overview", "/admin"], ["Analytics & reports", "/admin/analytics"]] },
  { name: "Properties", icon: Building2, items: [["Properties", "/admin/properties"], ["Property approvals", "/admin/approvals"], ["Categories & locations", "/admin/locations"], ["Featured listings", "/admin/featured"]] },
  { name: "People", icon: Users, items: [["All users", "/admin/users"], ["Landlords", "/admin/users?role=landlord"], ["Tenants", "/admin/users?role=tenant"], ["Agencies", "/admin/users?role=agency"]] },
  { name: "Trust & safety", icon: Flag, items: [["Listing reports", "/admin/reports"], ["Identity verification", "/admin/verification"], ["Reviews & ratings", "/admin/reviews"]] },
  { name: "Rentals", icon: BadgeCheck, items: [["Bookings", "/admin/bookings"], ["Availability", "/admin/availability"], ["Enquiries & messages", "/admin/enquiries"]] },
  { name: "Finance", icon: CircleDollarSign, items: [["Payments setup", "/admin/payments"], ["Transactions"], ["Deposits & refunds"], ["Commissions"], ["Landlord payouts"]] },
  { name: "Support", icon: Headset, items: [["Customer support", "/admin/support"], ["Disputes & complaints", "/admin/support?kind=complaint"], ["Notifications", "/admin/notifications"]] },
  { name: "Website", icon: Globe, items: [["Website management", "/admin/website"], ["Marketing campaigns"], ["Promotions & discounts"], ["Subscriptions"]] },
  { name: "Administration", icon: Settings, items: [["Staff", "/admin/users?role=admin"], ["Roles & permissions", "/admin/roles"], ["Audit logs", "/admin/audit"], ["System settings", "/admin/settings"]] },
];

export default function ControlShell({ name, admin, badges, children }: { name: string; admin: boolean; badges: Record<string, number>; children: React.ReactNode }) {
  const groups = admin ? [...ADMIN, MINE] : [MINE];
  const path = usePathname(), params = useSearchParams(), role = params.get("role"), kind = params.get("kind");
  const here = path + (role ? `?role=${role}` : kind ? `?kind=${kind}` : "");
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => { try { setNarrow(localStorage.getItem("adm-narrow") === "1"); } catch {} }, []);
  useEffect(() => setOpen(false), [here]);
  const collapse = () => { setNarrow(!narrow); try { localStorage.setItem("adm-narrow", narrow ? "0" : "1"); } catch {} };

  return (
    <div className={`adm${admin ? " boss" : ""}${narrow ? " narrow" : ""}${open ? " open" : ""}`}>
      <button className="amenu" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Menu /><span>{groups.flatMap((g) => g.items).find(([, href]) => href === here)?.[0] ?? "Menu"}</span><small>Menu</small>
      </button>
      {open && <button className="ashade" onClick={() => setOpen(false)} aria-label="Close menu" />}
      <aside className="aside">
        <div className="abrand">
          <i aria-hidden="true">{name.slice(0, 1).toUpperCase()}</i>
          <span><b>{name}</b><small>{admin ? "Administrator" : "Member"}</small></span>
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
                        : <span className="soon">{label}<small>Needs payments</small></span>}
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </nav>
        <Link className="aback" href="/"><ExternalLink /><span>View website</span></Link>
        <form action={logOut}><button className="aout"><LogOut /><span>Log out</span></button></form>
        <button className="acollapse" onClick={collapse} aria-label={narrow ? "Expand menu" : "Collapse menu"}>{narrow ? <ChevronsRight /> : <><ChevronsLeft /> <span>Collapse</span></>}</button>
      </aside>
      <div className="amain">{children}</div>
    </div>
  );
}
