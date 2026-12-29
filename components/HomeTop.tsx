"use client";
import { Map as MapIcon, Search, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import MapView, { type Pin } from "@/components/Map";

/** Search bar and map button at the top of the home page. The map loads only when asked for. */
export default function HomeTop({ pins, search, hint, show, hide, children }: {
  pins: Pin[]; search: string; hint: string; show: string; hide: string; children: ReactNode;
}) {
  const [open, setOpen] = useState<"search" | "map" | null>(null);
  const toggle = (v: "search" | "map") => setOpen(open === v ? null : v);
  return (
    <section className="hbar" id="search">
      <div>
        <button type="button" className="hsearch" aria-expanded={open === "search"} onClick={() => toggle("search")}>
          <i>{open === "search" ? <X /> : <Search />}</i><span><b>{search}</b><small>{hint}</small></span>
        </button>
        <button type="button" className="hmap" aria-expanded={open === "map"} aria-label={open === "map" ? hide : show} title={open === "map" ? hide : show} onClick={() => toggle("map")}>
          {open === "map" ? <X /> : <MapIcon />}{open !== "map" && pins.length > 0 && <small>{pins.length}</small>}
        </button>
      </div>
      <div className="hpanel" hidden={open !== "search"}>{children}</div>
      {open === "map" && <MapView pins={pins} fit />}
    </section>
  );
}
