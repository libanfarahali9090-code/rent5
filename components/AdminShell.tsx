"use client";
import { BarChart3, BadgeCheck, Building2, ChevronsLeft, ChevronsRight, CircleDollarSign, Flag, Globe, Headset, LayoutDashboard, Menu, Settings, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

// An item without an address is planned but not built, and is shown as such
type Item = [label: string, href?: string];
const GROUPS: { name: string; icon: LucideIcon; items: Item[] }[] = [
  { name: "Overview", icon: LayoutDashboard, items: [["Overview", "/admin"], ["Analytics & reports"]] },
  { name: "Properties", icon: Building2, items: [["Properties", "/admin/properties"], ["Property approvals", "/admin/approvals"], ["Categories & locations", "/admin/locations"], ["Featured listings"]] },
  { name: "People", icon: Users, items: [["All users", "/admin/users"], ["Landlords", "/admin/users?role=landlord"], ["Tenants", "/admin/users?role=tenant"], ["Agencies", "/admin/users?role=agency"]] },
  { name: "Trust & safety", icon: Flag, items: [["Listing reports", "/admin/reports"], ["Identity verification"], ["Reviews & ratings"]] },
  { name: "Rentals", icon: BadgeCheck, items: [["Bookings"], ["Availability"], ["Enquiries & messages"]] },
  { name: "Finance", icon: CircleDollarSign, items: [["Financial overview"], ["Transactions"], ["Deposits & refunds"], ["Commissions"], ["Landlord payouts"], ["Payment providers"]] },
  { name: "Support", icon: Headset, items: [["Customer support"], ["Disputes & complaints"], ["Notifications"]] },
  { name: "Website", icon: Globe, items: [["Website management"], ["Marketing campaigns"], ["Promotions & discounts"], ["Subscriptions"]] },
  { name: "Administration", icon: Settings, items: [["Staff", "/admin/users?role=admin"], ["Roles & permissions"], ["Audit logs"], ["System settings"]] },
];

export default function AdminShell({ name, waiting, reports, children }: { name: string; waiting: number; reports: number; children: React.ReactNode }) {
  const path = usePathname(), role = useSearchParams().get("role");
  const here = path + (role ? `?role=${role}` : "");
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => { try { setNarrow(localStorage.getItem("adm-narrow") === "1"); } catch {} }, []);
  useEffect(() => setOpen(false), [here]);
  const collapse = () => { setNarrow(!narrow); try { localStorage.setItem("adm-narrow", narrow ? "0" : "1"); } catch {} };
  const count: Record<string, number> = { "/admin/approvals": waiting, "/admin/reports": reports };

  return (
    <div className={`adm${narrow ? " narrow" : ""}${open ? " open" : ""}`}>
      <button className="amenu" onClick={() => setOpen(!open)} aria-expanded={open}><Menu /> Admin menu</button>
      <aside className="aside">
        <div className="abrand"><Building2 /><span><b>Control centre</b><small>{name}</small></span></div>
        <nav aria-label="Admin">
          {GROUPS.map((g) => {
            const active = g.items.some(([, href]) => href === here);
            const total = g.items.reduce((n, [, href]) => n + (count[href ?? ""] ?? 0), 0);
            return (
              <details key={g.name} name="adm" open={active || undefined} className={active ? "on" : ""}>
                <summary title={g.name} onClick={() => { if (narrow) collapse(); }}><g.icon /><span>{g.name}</span>{total > 0 && <em>{total}</em>}</summary>
                <ul>
                  {g.items.map(([label, href]) => (
                    <li key={label}>
                      {href ? <Link href={href} aria-current={href === here ? "page" : undefined}>{label}{count[href] > 0 && <em>{count[href]}</em>}</Link>
                        : <span className="soon">{label}<small>Soon</small></span>}
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </nav>
        <Link className="aback" href="/dashboard"><BarChart3 /><span>My dashboard</span></Link>
        <button className="acollapse" onClick={collapse} aria-label={narrow ? "Expand menu" : "Collapse menu"}>{narrow ? <ChevronsRight /> : <><ChevronsLeft /> <span>Collapse</span></>}</button>
      </aside>
      <div className="amain">{children}</div>
    </div>
  );
}
