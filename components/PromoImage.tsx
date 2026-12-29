"use client";
import { useState } from "react";
import { upload } from "@/lib/upload";

/** Uploads the picture as soon as it is chosen and puts its address in the form */
export default function PromoImage({ userId }: { userId: string }) {
  const [url, setUrl] = useState("");
  const [state, setState] = useState("");
  return (
    <label>Picture (optional)
      <input type="file" accept="image/*" onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return setUrl("");
        setState("Uploading picture…");
        try { setUrl(await upload(file, userId)); setState(""); }
        catch { setUrl(""); setState("The picture did not upload. Choose it again."); }
      }} />
      {state && <small role="status">{state}</small>}
      {url && <img src={url} alt="Chosen picture" style={{ maxWidth: "100%", borderRadius: 12 }} />}
      <input type="hidden" name="image" value={url} />
    </label>
  );
}
