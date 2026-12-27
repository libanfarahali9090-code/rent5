import Link from "next/link";
import { setBlocked, setBlockedMany } from "@/app/actions";
import PageHead from "@/components/PageHead";
import Submit from "@/components/Submit";
import { clean, day, filtered, requireAdmin, SORTS } from "@/lib/admin";
import { State, STATUS } from "@/lib/status";
import { CITIES, money, TYPES, type Listing } from "@/lib/types";

export const metadata = { title: "Properties" };
const SIZE = 20;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { db } = await requireAdmin();
  const s = await searchParams;
  const page = Math.max(1, Math.floor(Number(s.page)) || 1);
  const found = await filtered(db.from("listings").select("*, profiles!listings_owner_id_fkey(name)", { count: "exact" }), s)
    .range((page - 1) * SIZE, page * SIZE - 1);
  const rows = (found.data ?? []) as (Listing & { created_at: string; profiles: { name: string } | null })[];
  const pages = Math.max(1, Math.ceil((found.count ?? 0) / SIZE));
  const query = new URLSearchParams(Object.entries({ q: clean(s.q), status: s.status, type: s.type, city: s.city, sort: s.sort }).filter((e): e is [string, string] => !!e[1]));
  const to = (n: number) => `/admin/properties?${new URLSearchParams([...query, ["page", String(n)]])}`;
  const pick = (name: string, label: string, options: [string, string][]) => (
    <select name={name} defaultValue={s[name] ?? ""} aria-label={label}>
      <option value="">{label}</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
  return (
    <>
      <PageHead title="Properties" group="Properties" note={`${found.count ?? 0} found.`}>
        <a className="btn alt" href={`/admin/properties/export?${query}`}>Export CSV</a>
      </PageHead>
      {(s.error || found.error) && <p className="box error" role="alert">{s.error ?? "The list could not be loaded."}</p>}
      <form className="box afilters" action="/admin/properties" key={query.toString()}>
        <input name="q" defaultValue={clean(s.q)} placeholder="Search title or area" aria-label="Search" />
        {pick("status", "Any status", [...Object.entries(STATUS).map(([v, [t]]) => [v, t] as [string, string]), ["hidden", "Hidden by admin"]])}
        {pick("type", "Any category", TYPES.map((t) => [t, t]))}
        {pick("city", "Any city", CITIES.map((c) => [c.name, c.name]))}
        <select name="sort" defaultValue={s.sort ?? "new"} aria-label="Sort">{Object.entries(SORTS).map(([v, [t]]) => <option key={v} value={v}>{t}</option>)}</select>
        <button className="btn">Apply</button>
        <Link href="/admin/properties">Clear</Link>
      </form>

      <form id="bulk" action={setBlockedMany} />
      <div className="box atable">
        <table>
          <thead><tr><th><span className="sr">Select</span></th><th>Property</th><th>Landlord</th><th>Rent</th><th>Status</th><th>Added</th><th><span className="sr">Actions</span></th></tr></thead>
          <tbody>
            {rows.map((h) => (
              <tr key={h.id}>
                <td><input type="checkbox" name="id" value={h.id} form="bulk" aria-label={`Select ${h.title}`} /></td>
                <td className="aprop">{h.photos[0] ? <img src={h.photos[0]} alt="" /> : <span className="noimg" />}<span><Link href={`/listings/${h.id}`}>{h.title}</Link><small>{h.type} · {h.area}, {h.city}</small></span></td>
                <td>{h.profiles?.name}</td>
                <td>{money(h.price)}</td>
                <td><State h={h} /></td>
                <td>{day(h.created_at)}</td>
                <td>
                  <form action={setBlocked}>
                    <input type="hidden" name="id" value={h.id} /><input type="hidden" name="value" value={String(!h.blocked)} />
                    <Submit className={h.blocked ? "btn alt" : "btn danger"} confirmText={h.blocked ? undefined : "Hide this listing from the public?"}>{h.blocked ? "Unhide" : "Hide"}</Submit>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!found.error && rows.length === 0 && <p className="empty">No properties match.</p>}
      </div>
      <div className="abulk">
        <button className="btn danger" form="bulk" name="value" value="true">Hide selected</button>
        <button className="btn alt" form="bulk" name="value" value="false">Unhide selected</button>
        <span className="apages">
          {page > 1 && <Link className="btn alt" href={to(page - 1)}>Previous</Link>}
          Page {page} of {pages}
          {page < pages && <Link className="btn alt" href={to(page + 1)}>Next</Link>}
        </span>
      </div>
    </>
  );
}
