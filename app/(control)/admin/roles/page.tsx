import { setRole } from "@/app/actions-admin";
import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import Submit from "@/components/Submit";
import { clean, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Roles & permissions" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db, user } = await requireAdmin();
  const q = clean((await searchParams).q);
  const [perms, people] = await Promise.all([
    db.from("role_permissions").select("role,permission"),
    q ? db.from("profiles").select("id,name").ilike("name", `%${q}%`).limit(10) : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  const ids = (people.data ?? []).map((p) => p.id);
  const roles = ids.length ? (await db.from("user_roles").select("user_id,role").in("user_id", ids)).data ?? [] : [];
  const matrix = new Map<string, string[]>();
  for (const p of perms.data ?? []) matrix.set(p.role, [...(matrix.get(p.role) ?? []), p.permission.replace(/_/g, " ")]);
  return (
    <>
      <PageHead title="Roles & permissions" group="Administration" note="An administrator can do everything on this site. Add one only if you trust them fully." />
      <form className="box afilters" action="/admin/roles" key={q}>
        <input name="q" defaultValue={q} placeholder="Find a member by name" aria-label="Find a member by name" /><button className="btn">Search</button>
      </form>
      {q && ids.length === 0 && <div className="box empty">No member found.</div>}
      {(people.data ?? []).map((p) => {
        const has = roles.filter((r) => r.user_id === p.id).map((r) => r.role);
        return (
          <article className="box row" key={p.id}>
            <span><b>{p.name}</b><br /><small className="m">{has.join(", ")}</small></span>
            <span className="abulk">
              {["admin", "agency"].map((role) => {
                const on = has.includes(role);
                if (on && role === "admin" && p.id === user.id) return <small className="m" key={role}>You</small>;
                return (
                  <form action={setRole} key={role}>
                    <input type="hidden" name="user_id" value={p.id} /><input type="hidden" name="role" value={role} /><input type="hidden" name="q" value={q} />
                    {on && <input type="hidden" name="remove" value="1" />}
                    <Submit className="btn alt" confirmText={`${on ? "Remove" : "Give"} the ${role} role ${on ? "from" : "to"} ${p.name}?`}>{on ? "Remove" : "Make"} {role}</Submit>
                  </form>
                );
              })}
            </span>
          </article>
        );
      })}
      <div className="box"><h2>What each role can do</h2>
        <Setup show={!perms.error && matrix.size === 0} />
        <ul className="alist">{[...matrix].map(([role, list]) => <li key={role}><span><b>{role}</b>: {list.join(", ")}</span></li>)}</ul>
      </div>
    </>
  );
}
