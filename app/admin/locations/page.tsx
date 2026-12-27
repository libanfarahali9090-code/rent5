import Link from "next/link";
import { notFound } from "next/navigation";
import { saveLocation } from "@/app/actions";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/supabase-server";
import { CITIES } from "@/lib/types";

export const metadata = { title: "Locations" };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { db } = await requireUser();
  const allowed = await db.rpc("is_admin");
  if (allowed.data !== true) notFound();
  const { error } = await searchParams;
  const { data } = await db.from("locations").select("*").order("area");
  const rows = (data ?? []) as { id: number; city: string; area: string; active: boolean }[];
  return (
    <div className="places">
      <p><Link href="/admin">← Admin centre</Link></p>
      <h1>Neighbourhoods</h1>
      <p className="m">These appear as suggestions when a landlord lists a home. Disabled ones are not suggested.</p>
      {error && <p className="box error" role="alert">{error}</p>}
      <form action={saveLocation} className="box find">
        <select name="city" aria-label="City">{CITIES.map((c) => <option key={c.slug}>{c.name}</option>)}</select>
        <input name="area" minLength={2} maxLength={60} required placeholder="New neighbourhood" aria-label="Neighbourhood" />
        <Submit>Add</Submit>
      </form>
      {CITIES.filter((c) => rows.some((r) => r.city === c.name)).map((c) => (
        <section key={c.slug}>
          <h2>{c.name}</h2>
          <div className="box">
            {rows.filter((r) => r.city === c.name).map((r) => (
              <div className="place" key={r.id}>
                <form action={saveLocation}>
                  <input type="hidden" name="id" value={r.id} />
                  <input name="area" defaultValue={r.area} minLength={2} maxLength={60} required aria-label={`Rename ${r.area}`} />
                  <Submit className="btn alt">Rename</Submit>
                </form>
                <form action={saveLocation}>
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="active" value={String(!r.active)} />
                  <Submit className={r.active ? "btn danger" : "btn alt"}>{r.active ? "Disable" : "Enable"}</Submit>
                </form>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
