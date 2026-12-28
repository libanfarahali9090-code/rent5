import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Activity log" };

type Row = { id: number; action: string; detail: string; created_at: string; profiles: { name: string } | null };
const when = (d: string) => new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("admin_log").select("id,action,detail,created_at, profiles!admin_log_actor_id_fkey(name)").order("id", { ascending: false }).limit(100);
  const rows = (found.data ?? []) as unknown as Row[];
  return (
    <>
      <PageHead title="Activity log" group="Team" note="The last 100 admin actions, in Ethiopia time." />
      {found.error ? <SetupNotice /> : (
        <div className="box atable">
          <table>
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id}><td>{when(r.created_at)}</td><td>{r.profiles?.name ?? "Removed account"}</td><td>{r.action}</td><td>{r.detail}</td></tr>)}</tbody>
          </table>
          {rows.length === 0 && <p className="empty">Nothing recorded yet.</p>}
        </div>
      )}
    </>
  );
}
