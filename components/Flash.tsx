"use client";
import { useSearchParams } from "next/navigation";

export default function Flash() {
  const q = useSearchParams();
  const error = q.get("error"), note = q.get("note");
  return error || note ? <div className={error ? "box error" : "box"} role="status">{error ?? note}</div> : null;
}
