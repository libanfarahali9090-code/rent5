"use client";
import { CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSwipeClose } from "@/lib/overlay";

export type Command = { label: string; href: string };

export default function CommandMenu({ items, label, searchFor }: { items: Command[]; label: string; searchFor: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const [mac, setMac] = useState(false);
  const open = useCallback(() => { if (!dialog.current?.open) { setQ(""); setAt(0); dialog.current?.showModal(); } }, []);
  const close = useCallback(() => dialog.current?.close(), []);
  useSwipeClose(sheet, "down", close);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.userAgent));
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as Element).closest?.("input,textarea,select,[contenteditable]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (dialog.current?.open) close(); else open(); }
      else if (e.key === "/" && !typing) { e.preventDefault(); open(); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open, close]);

  const words = q.trim().toLowerCase();
  const found = items.filter((i) => i.label.toLowerCase().includes(words)).slice(0, 8);
  if (words) found.push({ label: `${searchFor} “${q.trim()}”`, href: `/properties?q=${encodeURIComponent(q.trim())}` });
  const on = Math.min(at, found.length - 1);
  const go = (c?: Command) => { if (!c) return; close(); router.push(c.href); };

  return (
    <>
      <button type="button" className="cmdopen" onClick={open} aria-label={label} aria-keyshortcuts="Control+K Meta+K /">
        <Search /><kbd>{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      <dialog ref={dialog} className="cmd" aria-label={label} onClick={(e) => { if (e.target === dialog.current) close(); }}>
        <div ref={sheet}>
          <label className="cmdfield"><Search />
            <input autoFocus value={q} placeholder={label} role="combobox" aria-expanded="true" aria-controls="cmdlist" aria-activedescendant={`cmd-${on}`}
              onChange={(e) => { setQ(e.target.value); setAt(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((on + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length); }
                else if (e.key === "Enter") { e.preventDefault(); go(found[on]); }
              }} />
          </label>
          <ul id="cmdlist" role="listbox">
            {found.map((c, i) => (
              <li key={c.href} id={`cmd-${i}`} role="option" aria-selected={i === on} onPointerMove={() => setAt(i)} onClick={() => go(c)}>
                <span>{c.label}</span>{i === on && <CornerDownLeft />}
              </li>
            ))}
          </ul>
          <p className="keys"><kbd>↑</kbd><kbd>↓</kbd> move <kbd>Enter</kbd> open <kbd>Esc</kbd> close <kbd>/</kbd> search from any page</p>
        </div>
      </dialog>
    </>
  );
}
