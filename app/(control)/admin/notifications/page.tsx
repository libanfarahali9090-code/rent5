import { sendBroadcast } from "@/app/actions-admin";
import PageHead from "@/components/PageHead";
import Submit from "@/components/Submit";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Send notifications" };

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHead title="Notifications" group="Support" note="Send a message that appears in members’ notifications. It is not an email or SMS." />
      <form action={sendBroadcast} className="box stack">
        <label>Who receives it<select name="audience"><option value="all">All members</option><option value="tenant">Tenants</option><option value="landlord">Landlords</option><option value="agency">Agencies</option></select></label>
        <label>Message<input name="body" minLength={3} maxLength={200} required /></label>
        <label>Page it opens (optional)<input name="link" placeholder="/properties" /></label>
        <Submit className="btn" confirmText="Send this to members now?">Send</Submit>
      </form>
    </>
  );
}
