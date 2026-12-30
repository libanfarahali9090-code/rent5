"use client";
import { X } from "lucide-react";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { closeOnBack, useSwipeClose } from "@/lib/overlay";

/** The search filters. On a phone they are a sheet that can be swiped down. */
export default function FilterSheet({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const box = () => document.getElementById("show-filters") as HTMLInputElement | null;
  const close = useCallback(() => { const b = box(); if (b?.checked) b.click(); }, []);
  useSwipeClose(panel, "down", close);
  useEffect(() => {
    let stop = () => {};
    const changed = () => { stop(); stop = box()?.checked ? closeOnBack(close) : () => {}; };
    const b = box();
    b?.addEventListener("change", changed);
    return () => { b?.removeEventListener("change", changed); stop(); };
  }, [close]);
  return (
    <>
      <label htmlFor="show-filters" className="sheetshade" aria-hidden="true" />
      <div className="fields stack" ref={panel}>
        <div className="grab"><b>Filters</b><label htmlFor="show-filters" aria-label="Close filters"><X /></label></div>
        {children}
      </div>
    </>
  );
}
