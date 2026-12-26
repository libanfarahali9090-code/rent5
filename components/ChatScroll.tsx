"use client";
import { useEffect, useRef } from "react";

/** Keeps the newest message in view when messages arrive */
export default function ChatScroll({ count, children }: { count: number; children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { if (el.current) el.current.scrollTop = el.current.scrollHeight; }, [count]);
  return <div className="chat" ref={el}>{children}</div>;
}
