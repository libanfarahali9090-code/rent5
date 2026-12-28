import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Audit logs" };
type Row = { id: number; action: string; target: string; created_at: string; profiles: { name: string } | null };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("audit_log").select("*, profiles!audit_log_actor_id_fkey(name)").order("id", { ascending: false }).limit(200);
  const rows = (found.data ?? []) as Row[];
  const when = (d: string) => new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });
  return (
    <>
      <PageHead title="Audit logs" group="Administration" note="The last 200 staff actions. Nobody can edit this list from the website." />
      <Setup show={found.error} />
      <div className="box atable"><table>
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>About</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><td>{when(r.created_at)}</td><td>{r.profiles?.name ?? "System"}</td><td>{r.action}</td><td>{r.target}</td></tr>)}</tbody>
      </table>{!found.error && rows.length === 0 && <p className="empty">Nothing recorded yet.</p>}</div>
    </>
  );
}
