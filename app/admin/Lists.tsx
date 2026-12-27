"use client";
import { Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { setBlocked } from "@/app/actions";
import Submit from "@/components/Submit";
import { State, STATUS } from "@/lib/status";

export type Home = { id: number; title: string; type: string; city: string; area: string; price: number; status: string; blocked: boolean; photo: string; owner: string; created_at: string };
export type Person = { id: string; name: string; joined: string; roles: string[]; homes: number };

const birr = (n: number) => `ETB ${n.toLocaleString("en")}`;
const stateOf = (h: Home) => (h.blocked ? "hidden" : h.status);
const label = (s: string) => (s === "hidden" ? "Hidden" : STATUS[s]?.[0] ?? s);

/** A spreadsheet must not run text that starts like a formula */
const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

function download(rows: Home[]) {
  const table = [["ID", "Title", "Type", "City", "Area", "Rent (ETB)", "Status", "Owner", "Created"],
    ...rows.map((h) => [h.id, h.title, h.type, h.city, h.area, h.price, label(stateOf(h)), h.owner, h.created_at.slice(0, 10)])];
  // The first character lets Excel read Amharic correctly
  const url = URL.createObjectURL(new Blob(["\uFEFF" + table.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = "rentspace-listings.csv"; a.click();
  URL.revokeObjectURL(url);
}

export function Listings({ homes }: { homes: Home[] }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("all");
  const [sort, setSort] = useState("new");
  const [limit, setLimit] = useState(20);
  const states = [...new Set(homes.map(stateOf))];
  const term = q.trim().toLowerCase();
  const found = homes
    .filter((h) => (state === "all" || stateOf(h) === state) && (!term || `${h.title} ${h.area} ${h.city} ${h.owner}`.toLowerCase().includes(term)))
    .sort((a, b) => (sort === "high" ? b.price - a.price : sort === "low" ? a.price - b.price : b.created_at.localeCompare(a.created_at)));

  return (
    <>
      <div className="adm-head">
        <h2>All listings</h2>
        <button type="button" className="btn alt" onClick={() => download(found)} disabled={!found.length}><Download /> Download CSV</button>
      </div>
      <div className="adm-find">
        <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(20); }} placeholder="Search title, area, city or owner" aria-label="Search listings" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort listings">
          <option value="new">Newest first</option><option value="high">Highest rent</option><option value="low">Lowest rent</option>
        </select>
      </div>
      <div className="adm-chips" role="group" aria-label="Filter by status">
        {["all", ...states].map((s) => (
          <button type="button" key={s} aria-pressed={state === s} onClick={() => { setState(s); setLimit(20); }}>
            {s === "all" ? "All" : label(s)}<b>{s === "all" ? homes.length : homes.filter((h) => stateOf(h) === s).length}</b>
          </button>
        ))}
      </div>
      {!found.length ? <div className="adm-empty">No listings match. Try another word or status.</div> : (
        <div className="adm-table" key={`${state}-${sort}`}>
          {found.slice(0, limit).map((h) => (
            <div className="adm-row" key={h.id}>
              <div className="adm-home">
                {h.photo ? <img src={h.photo} alt="" loading="lazy" /> : <span className="noimg" />}
                <div><Link href={`/listings/${h.id}`}>{h.title}</Link><span className="m">{h.area}, {h.owner}</span></div>
              </div>
              <span className="adm-num">{birr(h.price)}</span>
              <span><State h={h} /></span>
              <form action={setBlocked}>
                <input type="hidden" name="id" value={h.id} /><input type="hidden" name="value" value={String(!h.blocked)} />
                <Submit className={h.blocked ? "btn alt" : "btn hide"} confirmText={h.blocked ? undefined : `Hide “${h.title}” from the public?`}>{h.blocked ? "Unhide listing" : "Hide listing"}</Submit>
              </form>
            </div>
          ))}
        </div>
      )}
      {found.length > limit && <button type="button" className="btn alt adm-more" onClick={() => setLimit(limit + 20)}>Show more ({found.length - limit} left)</button>}
    </>
  );
}

export function Members({ people, total }: { people: Person[]; total: number }) {
  const [q, setQ] = useState("");
  const found = people.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <div className="adm-head"><h2>Members</h2><span className="m">{total} in total</span></div>
      <div className="adm-find"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" aria-label="Search members" /></div>
      {!found.length ? <div className="adm-empty">No member has that name.</div> : (
        <div className="adm-table">
          {found.slice(0, 50).map((p) => (
            <div className="adm-person" key={p.id}>
              <span className="avatar" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
              <div><b>{p.name}</b><span className="m">Joined {p.joined}, {p.homes} listing{p.homes === 1 ? "" : "s"}</span></div>
              <span className="adm-roles">{p.roles.map((r) => <em key={r} className={r}>{r}</em>)}</span>
            </div>
          ))}
        </div>
      )}
      {found.length > 50 && <p className="m">Showing 50. Search to find others.</p>}
    </>
  );
}
