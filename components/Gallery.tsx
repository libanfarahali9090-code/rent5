"use client";
import { useState, ViewTransition } from "react";
import { blurStyle } from "@/lib/blur";

export default function Gallery({ id, photos, title }: { id: number; photos: string[]; title: string }) {
  const [i, setI] = useState(0);
  if (photos.length === 0) return <div className="noimg shot" />;
  const step = (d: number) => setI((i + d + photos.length) % photos.length);
  return (
    <div className="gallery">
      <div className="main">
        <ViewTransition name={`photo-${id}`}><img className="shot" src={photos[i]} alt={`${title}, photo ${i + 1}`} style={blurStyle(photos[i])} /></ViewTransition>
        {photos.length > 1 && (
          <>
            <button type="button" className="arrow prev" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
            <button type="button" className="arrow next" onClick={() => step(1)} aria-label="Next photo">›</button>
          </>
        )}
        <span className="count">{i + 1} / {photos.length}</span>
      </div>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.map((p, n) => (
            <button type="button" key={p} className={n === i ? "on" : ""} onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`}><img src={p} alt="" /></button>
          ))}
        </div>
      )}
    </div>
  );
}
