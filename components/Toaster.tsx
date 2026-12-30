"use client";
import { useEffect, useState } from "react";

type Toast = { id: number; text: string; undo?: () => void };
export const toast = (text: string, undo?: () => void) => window.dispatchEvent(new CustomEvent("toast", { detail: { text, undo } }));

export default function Toaster() {
  const [item, setItem] = useState<Toast | null>(null);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    let n = 0;
    const show = (e: Event) => { setHeld(false); setItem({ id: ++n, ...(e as CustomEvent).detail }); };
    addEventListener("toast", show);
    return () => removeEventListener("toast", show);
  }, []);
  useEffect(() => {
    if (!item || held) return;
    const timer = setTimeout(() => setItem(null), 6000);
    return () => clearTimeout(timer);
  }, [item, held]);
  return (
    <div className="toasts" role="status">
      {item && (
        <div className="toast" key={item.id} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
          <span>{item.text}</span>
          {item.undo && <button type="button" onClick={() => { item.undo!(); setItem(null); }}>Undo</button>}
        </div>
      )}
    </div>
  );
}
