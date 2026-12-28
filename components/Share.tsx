"use client";
import { Check, Share2 } from "lucide-react";
import { useState } from "react";

export default function Share({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title, url: location.href });
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
    } catch {} // The person closed the share sheet
  };
  return <button type="button" className="btn alt ico" onClick={share} aria-label={copied ? "Link copied" : "Share"}>{copied ? <Check /> : <Share2 />}</button>;
}
