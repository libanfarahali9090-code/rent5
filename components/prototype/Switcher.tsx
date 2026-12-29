"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// PROTOTYPE: delete this folder once a design is chosen
export default function Switcher({ current, names }: { current: string; names: Record<string, string> }) {
  const router = useRouter();
  const keys = ["now", ...Object.keys(names)];
  const go = (step: number) => {
    const next = keys[(keys.indexOf(current) + step + keys.length) % keys.length];
    router.replace(next === "now" ? "/" : `/?variant=${next}`, { scroll: true });
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  return (
    <div className="pswitch" role="group" aria-label="Choose a design">
      <button onClick={() => go(-1)} aria-label="Previous design"><ChevronLeft /></button>
      <span>{current === "now" ? "Current design" : `${current}: ${names[current]}`}</span>
      <button onClick={() => go(1)} aria-label="Next design"><ChevronRight /></button>
    </div>
  );
}
