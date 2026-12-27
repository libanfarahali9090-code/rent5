import Link from "next/link";
import PageHead from "@/components/PageHead";
import { clean, day, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Users" };
const SIZE = 20;
const TITLES: Record<string, string> = { landlord: "Landlords", tenant: "Tenants", agency: "Agencies", admin: "Staff" };
type Member = { id: string; name: string; created_at: string };

export default async function Page({ searchParams }: { searchParams: Promise<{ role?: string; q?: string; page?: string }> }) {
  const { db } = await requireAdmin();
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
  const pages = Math.max(1, Math.ceil(count / SIZE));
  const to = (n: number) => `/admin/users?${new URLSearchParams({ ...(role && { role }), ...(q && { q }), page: String(n) })}`;
  const title = TITLES[role] ?? "All users";

  return (
    <>
      <PageHead title={title} group={role === "admin" ? "Administration" : "People"} note={`${count} found.`} />
      {failed && <p className="box error" role="alert">The list could not be loaded.</p>}
      <form className="box afilters" action="/admin/users" key={`${role}${q}`}>
        {role && <input type="hidden" name="role" value={role} />}
        <input name="q" defaultValue={q} placeholder="Search by name" aria-label="Search by name" />
        <button className="btn">Search</button>
      </form>
      <div className="box atable">
        <table>
          <thead><tr><th>Name</th><th>Roles</th><th>Listings</th><th>Registered</th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{(roles.data ?? []).filter((r) => r.user_id === m.id).map((r) => r.role).join(", ")}</td>
                <td>{(homes.data ?? []).filter((h) => h.owner_id === m.id).length}</td>
                <td>{day(m.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!failed && members.length === 0 && <p className="empty">No {title.toLowerCase()} found.</p>}
      </div>
      <div className="abulk"><span className="apages">
        {page > 1 && <Link className="btn alt" href={to(page - 1)}>Previous</Link>}
        Page {page} of {pages}
        {page < pages && <Link className="btn alt" href={to(page + 1)}>Next</Link>}
      </span></div>
    </>
  );
}
