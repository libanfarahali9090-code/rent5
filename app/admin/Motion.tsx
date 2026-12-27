"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const still = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up to a number once. The server already shows the final value. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (still()) return setShown(value);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 700);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown.toLocaleString("en")}</>;
}

export type Tab = { id: string; label: string; icon: React.ReactNode; badge?: number; content: React.ReactNode };

/** Sections as tabs. The marker slides to the chosen tab and the address keeps its #name. */
export function Tabs({ tabs, extra }: { tabs: Tab[]; extra?: React.ReactNode }) {
  const [active, setActive] = useState(tabs[0].id);
  const nav = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (tabs.some((t) => t.id === id)) setActive(id);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
    // Tab names never change while the page is open
  }, []);

  useLayoutEffect(() => {
    const place = () => {
      const on = nav.current?.querySelector<HTMLElement>("[aria-selected=true]");
      if (!on || !marker.current) return;
      Object.assign(marker.current.style, { width: `${on.offsetWidth}px`, height: `${on.offsetHeight}px`, transform: `translate(${on.offsetLeft}px,${on.offsetTop}px)`, opacity: "1" });
    };
    place();
    // Keep the chosen tab in view where the tabs scroll sideways
    const bar = nav.current, on = bar?.querySelector<HTMLElement>("[aria-selected=true]");
    if (bar && on) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [active]);

  function open(id: string) {
    setActive(id);
    history.replaceState(null, "", `#${id}`);
  }

  return (
    <>
      <aside className="adm-side">
        <div className="adm-tabs" role="tablist" aria-label="Admin sections" ref={nav}>
          <span className="adm-marker" ref={marker} aria-hidden="true" />
          {tabs.map((t) => (
            <button type="button" role="tab" key={t.id} id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={active === t.id} onClick={() => open(t.id)}>
              {t.icon}{t.label}{!!t.badge && <b>{t.badge}</b>}
            </button>
          ))}
        </div>
        {extra}
      </aside>
      <div className="adm-main">
        {tabs.map((t) => (
          <div className="adm-panelview" role="tabpanel" key={t.id} id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={active !== t.id}>{t.content}</div>
        ))}
      </div>
    </>
  );
}
