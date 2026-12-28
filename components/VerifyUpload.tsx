"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitVerification } from "@/app/actions-admin";
import { browser } from "@/lib/supabase-browser";

export default function VerifyUpload({ userId }: { userId: string }) {
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = new FormData(e.currentTarget).get("photo") as File;
    if (!file?.size) return setState("Choose a photo first.");
    setBusy(true); setState("Uploading…");
    try {
      // Shrinking it in the browser also removes location details from the photo
      const img = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * k; c.height = img.height * k;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not read the photo"))), "image/jpeg", 0.8));
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error } = await browser().storage.from("ids").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      const problem = await submitVerification(path);
      setState(problem);
      if (!problem) router.refresh();
    } catch (err) { setState((err as Error).message); }
    setBusy(false);
  }
  return (
    <form className="box stack" onSubmit={send}>
      <label>Photo of your ID card or passport<input name="photo" type="file" accept="image/*" required /></label>
      <label><span><input type="checkbox" required /> I agree that RentSpace staff may view this document to check my identity.</span></label>
      <button className="btn" disabled={busy}>Send for checking</button>
      {state && <p role="status">{state}</p>}
    </form>
  );
}
