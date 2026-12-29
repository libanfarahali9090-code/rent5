import PageHead from "@/components/PageHead";
import { requireAdmin } from "@/lib/admin";
import { paymentsReady } from "@/lib/chapa";
import { contactEmail, contactPhone, settings } from "@/lib/settings";
import { BOOKING_ENABLED } from "@/lib/types";

export const metadata = { title: "System settings" };

export default async function Page() {
  const { db } = await requireAdmin();
  const site = await settings();
  const script = !(await db.from("tickets").select("id", { head: true, count: "exact" })).error;
  const rows: [string, boolean, string][] = [
    ["Latest database script (0006)", script, "Run it in Supabase > SQL Editor"],
    ["Website address", !!process.env.NEXT_PUBLIC_SITE_URL, "Set NEXT_PUBLIC_SITE_URL in Vercel"],
    ["Public contact email", !!contactEmail(site), "Add it in Website settings"],
    ["Public contact phone", !!contactPhone(site), "Add it in Website settings"],
    ["Online booking", BOOKING_ENABLED, "Off until the legal rules are confirmed"],
    ["Online payments", paymentsReady(), "See Payments & prices"],
  ];
  return (
    <>
      <PageHead title="System settings" group="Administration" note="What is set up and what is still missing. Secret values are never shown." />
      <div className="box"><ul className="alist">{rows.map(([label, on, how]) => <li key={label}><span><b>{label}</b><br />{!on && <small className="m">{how}</small>}</span><span className={`status ${on ? "approved" : "requested"}`}>{on ? "Set" : "Not set"}</span></li>)}</ul></div>
    </>
  );
}
