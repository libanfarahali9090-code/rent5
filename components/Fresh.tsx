"use client";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

/** Coming back to the site keeps the old page on screen while newer data is fetched */
export default function Fresh() {
  const router = useRouter();
  useEffect(() => {
    let left = 0;
    const refresh = () => startTransition(() => router.refresh());
    const seen = () => {
      if (document.visibilityState === "hidden") left = Date.now();
      else if (left && Date.now() - left > 30000) refresh();
    };
    document.addEventListener("visibilitychange", seen);
    addEventListener("online", refresh);
    return () => { document.removeEventListener("visibilitychange", seen); removeEventListener("online", refresh); };
  }, [router]);
  return null;
}
