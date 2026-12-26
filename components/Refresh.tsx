"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Refresh({ seconds = 10 }) {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => router.refresh(), seconds * 1000); return () => clearInterval(t); }, [router, seconds]);
  return null;
}
