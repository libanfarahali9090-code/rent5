import Link from "next/link";
import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { clean, day, requireAdmin } from "@/lib/admin";
import { setRole, suspendUser } from "../manage";

export const metadata = { title: "Users" };
const SIZE = 20;
const TITLES: Record<string, string> = { landlord: "Landlords", tenant: "Tenants", agency: "Agencies", admin: "Staff & roles" };
type Member = { id: string; name: string; created_at: string };

export default async function Page({ searchParams }: { searchParams: Promise<{ role?: string; q?: string; page?: string }> }) {
  const { db, user } = await requireAdmin();
  const s = await searchParams;
  const role = s.role && TITLES[s.role] ? s.role : "";
  const q = clean(s.q), page = Math.max(1, Math.floor(Number(s.page)) || 1);
  const range = [(page - 1) * SIZE, page * SIZE - 1] as const;

  let members: Member[], count: number, failed: boolean;
  if (role) {
    let find = db.from("user_roles").select("user_id, profiles!user_roles_user_id_fkey!inner(id,name,created_at)", { count: "exact" })
      .eq("role", role).order("created_at", { ascending: false }).range(...range);
    if (q) find = find.ilike("profiles.name", `%${q}%`);
    const r = await find;
    members = ((r.data ?? []) as unknown as { profiles: Member }[]).map((x) => x.profiles);
    count = r.count ?? 0; failed = !!r.error;
  } else {
    let find = db.from("profiles").select("id,name,created_at", { count: "exact" }).order("created_at", { ascending: false }).range(...range);
    if (q) find = find.ilike("name", `%${q}%`);
    const r = await find;
    members = (r.data ?? []) as Member[]; count = r.count ?? 0; failed = !!r.error;
  }
  const ids = members.map((m) => m.id);
  const [roles, homes] = ids.length ? await Promise.all([
    db.from("user_roles").select("user_id,role").in("user_id", ids),
    db.from("listings").select("owner_id").in("owner_id", ids).limit(1000),
  ]) : [{ data: [] }, { data: [] }];
  const blocks = await db.from("suspensions").select("user_id");
  const blocked = new Set((blocks.data ?? []).map((b) => b.user_id));
  const pages = Math.max(1, Math.ceil(count / SIZE));
  const to = (n: number) => `/admin/users?${new URLSearchParams({ ...(role && { role }), ...(q && { q }), page: String(n) })}`;
  const title = TITLES[role] ?? "All users";
  const has = (id: string, r: string) => (roles.data ?? []).some((x) => x.user_id === id && x.role === r);
  const from = to(page);

  return (
    <>
      <PageHead title={title} group={role === "admin" ? "Team" : "People"} note={`${count} found.`} />
      {failed && <p className="box error" role="alert">The list could not be loaded.</p>}
      {blocks.error && <SetupNotice />}
      <form className="box afilters" action="/admin/users" key={`${role}${q}`}>
        {role && <input type="hidden" name="role" value={role} />}
        <input name="q" defaultValue={q} placeholder="Search by name" aria-label="Search by name" />
        <button className="btn">Search</button>
      </form>
      <div className="box atable">
        <table>
          <thead><tr><th>Name</th><th>Roles</th><th>Listings</th><th>Registered</th><th>Actions</th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>{m.name} {blocked.has(m.id) && <span className="pill bad">Blocked</span>}</td>
                <td>{(roles.data ?? []).filter((r) => r.user_id === m.id).map((r) => <span className="pill" key={r.role}>{r.role}</span>)}</td>
                <td>{(homes.data ?? []).filter((h) => h.owner_id === m.id).length}</td>
                <td>{day(m.created_at)}</td>
                <td>
                  {!blocks.error && (
                    <details className="amanage">
                      <summary>Manage</summary>
                      <div>
                        {(["agency", "support", "admin"] as const).filter((r) => !(r === "admin" && m.id === user.id)).map((r) => (
                          <form action={setRole} key={r}>
                            <input type="hidden" name="from" value={from} /><input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="role" value={r} /><input type="hidden" name="give" value={String(!has(m.id, r))} />
                            <Submit className="btn alt" confirmText={r === "admin" ? (has(m.id, r) ? `Remove admin access from ${m.name}?` : `Give ${m.name} full control of the website?`) : undefined}>
                              {has(m.id, r) ? "Remove" : "Make"} {r}{has(m.id, r) ? " role" : ""}
                            </Submit>
                          </form>
                        ))}
                        {m.id !== user.id && !has(m.id, "admin") && (
                          <form action={suspendUser}>
                            <input type="hidden" name="from" value={from} /><input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="block" value={String(!blocked.has(m.id))} />
                            {!blocked.has(m.id) && <input name="reason" maxLength={300} placeholder="Reason (they can see it)" aria-label="Reason for blocking" />}
                            <Submit className={blocked.has(m.id) ? "btn alt" : "btn danger"} confirmText={blocked.has(m.id) ? undefined : `Block ${m.name}? Their homes will be hidden.`}>{blocked.has(m.id) ? "Unblock" : "Block user"}</Submit>
                          </form>
                        )}
                      </div>
                    </details>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!failed && members.length === 0 && <p className="empty">No people found.</p>}
      </div>
      <div className="abulk"><span className="apages">
        {page > 1 && <Link className="btn alt" href={to(page - 1)}>Previous</Link>}
        Page {page} of {pages}
        {page < pages && <Link className="btn alt" href={to(page + 1)}>Next</Link>}
      </span></div>
    </>
  );
}
