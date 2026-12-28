"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** A gold line at the top as soon as a link is tapped, until the new page is there. */
export default function Progress() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [busy, setBusy] = useState(false);
  useEffect(() => setBusy(false), [here]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute("download")) return;
      const to = new URL(a.href, location.href);
      if (to.origin !== location.origin || to.pathname + to.search === location.pathname + location.search) return;
      if (to.pathname.endsWith("/export")) return; // a file download, the page stays
      setBusy(true);
      clearTimeout(timer);
      timer = setTimeout(() => setBusy(false), 15000);
    };
    document.addEventListener("click", click, true);
    return () => { document.removeEventListener("click", click, true); clearTimeout(timer); };
  }, []);
  return busy ? <div className="progress" role="progressbar" aria-label="Loading" /> : null;
}
