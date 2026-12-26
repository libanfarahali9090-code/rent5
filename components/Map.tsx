"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { CENTER, money } from "@/lib/types";

export type Pin = { id: number; title: string; price: number; lat: number | null; lng: number | null };

export default function MapView({ pins = [], center, zoom = 12, onPick, start }: {
  pins?: Pin[]; center?: [number, number]; zoom?: number; onPick?: (lat: number, lng: number) => void;
  /** Where to look first, without placing a marker */
  start?: [number, number];
}) {
  const el = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const key = JSON.stringify([pins, center, zoom, start]);

  useEffect(() => {
    let cancelled = false, remove = () => {};
    import("maplibre-gl").then(({ Map, Marker, NavigationControl, Popup, setWorkerUrl }) => {
      if (cancelled || !el.current) return;
      setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      const map = new Map({
        container: el.current, center: center ?? start ?? CENTER, zoom,
        // On phones one finger scrolls the page and two move the map
        cooperativeGestures: !pick.current,
        style: { version: 8,
          sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256,
            maxzoom: 19, attribution: "© OpenStreetMap contributors" } },
          layers: [{ id: "osm", type: "raster", source: "osm" }] },
      });
      remove = () => map.remove();
      map.addControl(new NavigationControl({ showCompass: false }), "top-right");
      for (const p of pins) {
        if (p.lat == null || p.lng == null) continue;
        const a = document.createElement("a");
        a.href = `/listings/${p.id}`; a.textContent = `${p.title}: ${money(p.price)} / month`;
        const tag = document.createElement("button");
        tag.type = "button"; tag.className = "pin"; tag.textContent = money(p.price); tag.setAttribute("aria-label", a.textContent);
        new Marker({ element: tag, anchor: "bottom" }).setLngLat([p.lng, p.lat]).setPopup(new Popup({ offset: 34 }).setDOMContent(a)).addTo(map);
      }
      if (pick.current) {
        let marker: InstanceType<typeof Marker> | null = center ? new Marker({ color: "#102C46" }).setLngLat(center).addTo(map) : null;
        map.on("click", (e) => {
          if (marker) marker.setLngLat(e.lngLat); else marker = new Marker({ color: "#102C46" }).setLngLat(e.lngLat).addTo(map);
          pick.current?.(e.lngLat.lat, e.lngLat.lng);
        });
      }
    }).catch(console.error);
    return () => { cancelled = true; remove(); };
    // The map is rebuilt only when its data changes
  }, [key]);

  return <div ref={el} className="map" style={{ height: 280 }} />;
}
