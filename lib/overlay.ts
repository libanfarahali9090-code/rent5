import { useEffect, type RefObject } from "react";

type Watcher = { onclose: (() => void) | null; destroy(): void };

/** While open, Android's back gesture closes the panel instead of leaving the page. Returns a clean-up. */
export function closeOnBack(close: () => void) {
  const Watch = (window as unknown as { CloseWatcher?: new () => Watcher }).CloseWatcher;
  const watcher = Watch ? new Watch() : null;
  if (watcher) watcher.onclose = close;
  const key = (e: KeyboardEvent) => { if (!watcher && e.key === "Escape") close(); };
  addEventListener("keydown", key);
  return () => { watcher?.destroy(); removeEventListener("keydown", key); };
}

/** Drag a panel away. It follows the finger, and can be caught and dragged back at any moment. */
export function useSwipeClose(ref: RefObject<HTMLElement | null>, way: "down" | "left", close: () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x = 0, y = 0, at = 0, moved = 0, state: "off" | "maybe" | "drag" = "off";
    const start = (e: TouchEvent) => {
      // A sheet that is scrolled down should scroll back up first
      if (e.touches.length !== 1 || (way === "down" && el.scrollTop > 0)) return;
      x = e.touches[0].clientX; y = e.touches[0].clientY; at = e.timeStamp; moved = 0; state = "maybe";
    };
    const move = (e: TouchEvent) => {
      if (state === "off") return;
      const dx = e.touches[0].clientX - x, dy = e.touches[0].clientY - y;
      const along = way === "down" ? dy : -dx, across = way === "down" ? Math.abs(dx) : Math.abs(dy);
      if (state === "maybe") {
        if (Math.abs(along) < 8 && across < 8) return;
        state = along > across ? "drag" : "off";
        if (state === "off") return;
      }
      e.preventDefault();
      moved = Math.max(0, along);
      el.style.transition = "none";
      el.style.translate = way === "down" ? `0 ${moved}px` : `${-moved}px 0`;
    };
    const end = (e: TouchEvent) => {
      if (state === "drag") {
        el.style.transition = ""; el.style.translate = "";
        if (moved > 100 || (moved > 30 && moved / (e.timeStamp - at) > 0.5)) close();
      }
      state = "off";
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", end); };
  }, [ref, way, close]);
}
