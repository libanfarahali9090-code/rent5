"use client";
import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { inTriangle, type Point } from "@/lib/triangle";

type Kind = { label: string; type: string; href: string };

/**
 * Property types, each with its cities beside it. Moving diagonally towards the cities crosses
 * other types, so a change waits while the pointer is heading for the submenu.
 */
export default function BrowseMenu({ label, all, kinds, cities }: { label: string; all: string; kinds: Kind[]; cities: { name: string; label: string }[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const sub = useRef<HTMLDivElement>(null);
  const last = useRef<Point>({ x: 0, y: 0 });
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => () => { clearTimeout(wait.current); clearTimeout(leave.current); }, []);

  const move = (e: PointerEvent, i: number) => {
    const now = { x: e.clientX, y: e.clientY }, before = last.current, box = sub.current?.getBoundingClientRect();
    last.current = now;
    clearTimeout(wait.current);
    if (i === at) return;
    const aiming = box && now.x > before.x && inTriangle(now, before, { x: box.left, y: box.top }, { x: box.left, y: box.bottom });
    if (aiming) wait.current = setTimeout(() => setAt(i), 300);
    else setAt(i);
  };

  return (
    <div className="browse" onPointerEnter={(e) => { if (e.pointerType === "mouse") { clearTimeout(leave.current); setOpen(true); } }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") leave.current = setTimeout(() => setOpen(false), 250); }}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{label}<ChevronDown /></button>
      {open && (
        <div className="flyout">
          <ul>
            <li><Link href="/properties">{all}</Link></li>
            {kinds.map((k, i) => (
              <li key={k.type} className={i === at ? "on" : ""} onPointerMove={(e) => move(e, i)} onFocus={() => setAt(i)}>
                <Link href={k.href}>{k.label}<ChevronRight /></Link>
              </li>
            ))}
          </ul>
          <div className="subfly" ref={sub} onPointerEnter={() => clearTimeout(wait.current)}>
            <b>{kinds[at].label}</b>
            {cities.map((c) => <Link key={c.name} href={{ pathname: "/properties", query: { type: kinds[at].type, city: c.name } }}>{c.label}</Link>)}
          </div>
        </div>
      )}
    </div>
  );
}
