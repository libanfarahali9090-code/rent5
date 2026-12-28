import PageHead from "@/components/PageHead";
import { requireAdmin } from "@/lib/admin";
import { BOOKING_ENABLED } from "@/lib/types";

export const metadata = { title: "System settings" };

export default async function Page() {
  const { db } = await requireAdmin();
  const script = !(await db.from("audit_log").select("id", { head: true, count: "exact" })).error;
  const rows: [string, boolean, string][] = [
    ["Latest database script (0005)", script, "Run it in Supabase > SQL Editor"],
    ["Website address", !!process.env.NEXT_PUBLIC_SITE_URL, "Set NEXT_PUBLIC_SITE_URL in Vercel"],
    ["Public contact email", !!process.env.NEXT_PUBLIC_CONTACT_EMAIL, "Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel"],
    ["Public contact phone", !!process.env.NEXT_PUBLIC_CONTACT_PHONE, "Set NEXT_PUBLIC_CONTACT_PHONE in Vercel"],
    ["Online booking", BOOKING_ENABLED, "Off until the legal rules are confirmed"],
    ["Online payments", false, "No payment provider is connected"],
  ];
  return (
    <>
      <PageHead title="System settings" group="Administration" note="What is set up and what is still missing. Secret values are never shown." />
      <div className="box"><ul className="alist">{rows.map(([label, on, how]) => <li key={label}><span><b>{label}</b><br />{!on && <small className="m">{how}</small>}</span><span className={`status ${on ? "approved" : "requested"}`}>{on ? "Set" : "Not set"}</span></li>)}</ul></div>
    </>
  );
}
