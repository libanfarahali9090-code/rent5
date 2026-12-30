"use client";
import Link from "next/link";
import { useState, type ComponentProps } from "react";

/** Fetches the whole next page as soon as the link is pointed at or touched */
export default function IntentLink(props: ComponentProps<typeof Link>) {
  const [hot, setHot] = useState(false);
  const warm = () => setHot(true);
  return <Link {...props} prefetch={hot ? true : null} onPointerEnter={warm} onTouchStart={warm} onFocus={warm} />;
}
