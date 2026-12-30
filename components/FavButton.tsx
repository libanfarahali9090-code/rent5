"use client";
import { Heart } from "lucide-react";
import { startTransition, useOptimistic } from "react";
import { toggleFavorite } from "@/app/actions";
import { toast } from "@/components/Toaster";

const data = (id: number, saved: boolean) => {
  const f = new FormData();
  f.set("id", String(id)); f.set("saved", saved ? "1" : "0");
  return f;
};

export default function FavButton({ id, saved }: { id: number; saved: boolean }) {
  const [shown, show] = useOptimistic(saved);
  async function press(f: FormData) {
    const was = f.get("saved") === "1";
    show(!was);
    await toggleFavorite(f);
    // Only said once it has really happened; undo adds the home again
    if (was) toast("Removed from saved", () => startTransition(() => toggleFavorite(data(id, false))));
  }
  return (
    <form action={press}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="saved" value={shown ? "1" : "0"} />
      <button className="fav" aria-label={shown ? "Remove from saved" : "Save"} aria-pressed={shown}><Heart fill={shown ? "currentColor" : "none"} /></button>
    </form>
  );
}
