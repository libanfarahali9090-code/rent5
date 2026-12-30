"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

/** A key for one submission. Sending it twice does the work once; the next submission gets a new key. */
export default function Once() {
  const { pending } = useFormStatus();
  const [key, setKey] = useState("");
  useEffect(() => { if (!pending) setKey(crypto.randomUUID()); }, [pending]);
  return <input type="hidden" name="once" value={key} readOnly />;
}
