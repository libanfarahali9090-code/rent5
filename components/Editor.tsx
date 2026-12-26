"use client";
import { useState } from "react";
import { saveListing } from "@/app/actions";
import MapView from "@/components/Map";
import { browser } from "@/lib/supabase-browser";
import { AMENITIES, TYPES, type Listing } from "@/lib/types";

// Resize in the browser to save storage space; this also strips location metadata from photos
async function upload(file: File, userId: string) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not read photo"))), "image/jpeg", 0.78));
  const bucket = browser().storage.from("photos");
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

export default function Editor({ listing: l, userId }: { listing?: Listing; userId: string }) {
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(l?.lat != null && l.lng != null ? { lat: l.lat, lng: l.lng } : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    form.delete("files");
    if (files.length > 8) return setError("Choose at most 8 photos.");
    setBusy(true); setError("");
    try {
      const photos: string[] = [];
      for (const file of files) photos.push(await upload(file, userId));
      const problem = await saveListing(l?.id ?? null, form, photos);
      if (problem) setError(problem);
    } catch (err) {
      // A successful save redirects by throwing; let Next.js handle that
      if ((err as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw err;
      setError((err as Error).message);
    }
    setBusy(false);
  }
  const field = (name: keyof Listing, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label>{label}<input name={name} defaultValue={l ? String(l[name]) : ""} required {...props} /></label>
  );
  return (
    <form className="box form" onSubmit={submit}>
      <h1>{l ? "Edit listing" : "List your property"}</h1>
      {field("title", "Title", { minLength: 3, maxLength: 120 })}
      <label>Type<select name="type" defaultValue={l?.type}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
      {field("area", "Neighbourhood")}
      {field("price", "Monthly rent (€)", { type: "number", min: 1, max: 100000 })}
      {field("beds", "Bedrooms", { type: "number", min: 0, max: 50 })}
      {field("baths", "Bathrooms", { type: "number", min: 0, max: 50 })}
      {field("size", "Size (m²)", { type: "number", min: 1 })}
      <label>Description<textarea name="description" rows={5} maxLength={4000} defaultValue={l?.description} /></label>
      <div className="chips">{AMENITIES.map((a) => <label key={a}><input type="checkbox" name="amenities" value={a} defaultChecked={l?.amenities.includes(a)} /> {a}</label>)}</div>
      {field("reference_index", "Rent reference index", { required: false })}
      {field("registry_number", "Property ID / registry number, if any", { required: false })}
      <label>Photos (up to 8{l ? ", new ones replace the old" : ""})<input name="files" type="file" accept="image/*" multiple required={!l} /></label>
      <p className="m">Tap the map to mark the approximate location.</p>
      <MapView center={l?.lat != null && l.lng != null ? [l.lng, l.lat] : undefined} onPick={(lat, lng) => setPin({ lat, lng })} />
      <input type="hidden" name="lat" value={pin?.lat ?? ""} />
      <input type="hidden" name="lng" value={pin?.lng ?? ""} />
      <label><input type="checkbox" name="published" defaultChecked={l?.published ?? true} /> Visible to everyone</label>
      {error && <p className="box error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save listing"}</button>
    </form>
  );
}
