"use client";
import { Map as MapIcon, X } from "lucide-react";
import { useState } from "react";
import MapView, { type Pin } from "@/components/Map";

/** The map loads only when someone asks for it, so the home page stays light on mobile data */
export default function HomeMap({ pins, show, hide }: { pins: Pin[]; show: string; hide: string }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={open ? "homemap open" : "homemap"}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <X /> : <MapIcon />} {open ? hide : show}{!open && pins.length > 0 && <small>{pins.length}</small>}
      </button>
      {open && <MapView pins={pins} fit />}
    </section>
  );
}
