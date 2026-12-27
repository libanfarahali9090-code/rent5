"use client";
import { useEffect, useState } from "react";
import { saveListing } from "@/app/actions";
import MapView from "@/components/Map";
import { fieldsFor } from "@/lib/fields";
import { browser } from "@/lib/supabase-browser";
import { AMENITIES, CITIES, TYPES, type Listing } from "@/lib/types";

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

export default function Editor({ listing: l, userId, places }: { listing?: Listing; userId: string; places: { city: string; area: string }[] }) {
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(l?.lat != null && l.lng != null ? { lat: l.lat, lng: l.lng } : null);
  const [city, setCity] = useState(CITIES.find((c) => c.name === l?.city) ?? CITIES[0]);
  const [type, setType] = useState(l?.type ?? TYPES[0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  function add(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = "";
    setError(files.length + chosen.length > 8 ? "You can add up to 8 photos." : "");
    setFiles([...files, ...chosen].slice(0, 8));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const form = new FormData(e.currentTarget);
    form.set("intent", button?.value ?? "submit");
    if (!l && files.length === 0) return setError("Add at least one photo.");
    setError("");
    try {
      const photos: string[] = [];
      for (const [n, file] of files.entries()) {
        setBusy(`Uploading photo ${n + 1} of ${files.length}…`);
        photos.push(await upload(file, userId));
      }
      setBusy("Saving…");
      const problem = await saveListing(l?.id ?? null, form, photos);
      if (problem) setError(problem);
    } catch (err) {
      // A successful save redirects by throwing; let Next.js handle that
      if ((err as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw err;
      setError((err as Error).message);
    }
    setBusy("");
  }
  const live = !!l && !["draft", "rejected", "archived"].includes(l.status);
  const field = (name: keyof Listing, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label>{label}<input name={name} defaultValue={l ? String(l[name]) : ""} required {...props} /></label>
  );
  return (
    <form className="editor" onSubmit={submit}>
      <h1>{l ? "Edit listing" : "List your property"}</h1>
      <p className="m">Listing is free. Fields are required unless marked optional.</p>

      <section className="box">
        <h2><i>1</i> The basics</h2>
        {field("title", "Title", { minLength: 3, maxLength: 120, placeholder: "e.g. Bright apartment near the river" })}
        <div className="fieldrow">
          <label>Property type<select name="type" value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>City<select name="city" value={city.name} onChange={(e) => setCity(CITIES.find((c) => c.name === e.target.value)!)}>{CITIES.map((c) => <option key={c.slug}>{c.name}</option>)}</select></label>
          {field("area", "Sub-city or neighbourhood", { placeholder: "e.g. Bole", list: "areas" })}
          <datalist id="areas">{places.filter((p) => p.city === city.name).map((p) => <option key={p.area} value={p.area} />)}</datalist>
        </div>
      </section>

      <section className="box">
        <h2><i>2</i> Price and size</h2>
        <div className="fieldrow">
          {field("price", "Monthly rent (ETB)", { type: "number", min: 1, max: 100000000 })}
          {field("size", "Size (m²)", { type: "number", min: 1 })}
          {type === "Commercial" ? <input type="hidden" name="beds" value="0" /> : field("beds", "Bedrooms", { type: "number", min: 0, max: 50 })}
          {field("baths", "Bathrooms", { type: "number", min: 0, max: 50 })}
        </div>
      </section>

      <section className="box">
        <h2><i>3</i> {type} details</h2>
        <p className="m">All optional.</p>
        <div className="fieldrow" key={type}>
          {fieldsFor(type).map((f) => {
            const name = `d_${f.key}`, value = l?.details?.[f.key];
            if (f.kind === "check") return <label key={f.key}><input type="checkbox" name={name} defaultChecked={value === true} /> {f.label}</label>;
            if (f.kind === "select") return (
              <label key={f.key}>{f.label}<select name={name} defaultValue={String(value ?? "")}><option value="">Not stated</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</select></label>
            );
            return (
              <label key={f.key}>{f.label}<input name={name} type={f.kind} defaultValue={String(value ?? "")}
                {...(f.kind === "number" ? { min: 0, max: f.max } : f.kind === "text" ? { maxLength: 500 } : {})} /></label>
            );
          })}
        </div>
      </section>

      <section className="box">
        <h2><i>4</i> Description and amenities</h2>
        <label>Description (optional)<textarea name="description" rows={5} maxLength={4000} defaultValue={l?.description} placeholder="Furniture, bills included, nearby transport, house rules…" /></label>
        <div className="choices">{AMENITIES.map((a) => <label key={a}><input type="checkbox" name="amenities" value={a} defaultChecked={l?.amenities.includes(a)} /><span>{a}</span></label>)}</div>
      </section>

      <section className="box">
        <h2><i>5</i> Photos</h2>
        {l && l.photos.length > 0 && files.length === 0 && (
          <>
            <p className="m">Current photos. Adding new ones replaces all of these.</p>
            <div className="photos">{l.photos.map((u) => <figure key={u}><img src={u} alt="" /></figure>)}</div>
          </>
        )}
        <div className="photos">
          {previews.map((u, n) => (
            <figure key={u}>
              <img src={u} alt={`Selected photo ${n + 1}`} />
              <figcaption>
                {n === 0 ? <b>Cover</b> : <button type="button" onClick={() => setFiles([files[n], ...files.filter((_, i) => i !== n)])}>Make cover</button>}
                <button type="button" onClick={() => setFiles(files.filter((_, i) => i !== n))}>Remove</button>
              </figcaption>
            </figure>
          ))}
        </div>
        {files.length < 8 && <label className="drop">＋ Add photos ({files.length} of 8)<input type="file" accept="image/*" multiple onChange={add} /></label>}
      </section>

      <section className="box">
        <h2><i>6</i> Location</h2>
        <p className="m">Tap the map to mark the approximate location (optional). {pin ? "✓ Location marked." : ""}</p>
        <MapView center={l?.lat != null && l.lng != null ? [l.lng, l.lat] : undefined} start={city.center} onPick={(lat, lng) => setPin({ lat, lng })} />
        <input type="hidden" name="lat" value={pin?.lat ?? ""} />
        <input type="hidden" name="lng" value={pin?.lng ?? ""} />
      </section>

      <section className="box">
        <h2><i>7</i> Reference</h2>
        <input type="hidden" name="reference_index" value={l?.reference_index ?? ""} />
        {field("registry_number", "Property or title reference (optional)", { required: false })}
      </section>

      {error && <p className="box error" role="alert">{error}</p>}
      <p className="m">{live ? "Changing the title, type, place, description, details or photos sends the listing back for review." : "An administrator reviews every listing before it goes live."}</p>
      <button className="btn wide" value="submit" disabled={!!busy}>{busy || (live ? "Save changes" : "Submit for review")}</button>
      {!live && <button className="btn alt wide" value="draft" disabled={!!busy}>Save as draft</button>}
    </form>
  );
}
