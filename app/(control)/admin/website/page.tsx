import PageHead from "@/components/PageHead";
import SetupNotice from "@/components/SetupNotice";
import Submit from "@/components/Submit";
import { requireAdmin } from "@/lib/admin";
import { saveSettings } from "../manage";

export const metadata = { title: "Website settings" };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("site_settings").select("key,value");
  const s: Record<string, string> = Object.fromEntries((found.data ?? []).map((r) => [r.key, r.value]));
  return (
    <>
      <PageHead title="Website settings" group="Website" note="Changes show on the public website as soon as you save." />
      {found.error ? <SetupNotice /> : (
        <form className="box aform" action={saveSettings} key={JSON.stringify(s)}>
          <label className="check"><input type="checkbox" name="announcement_on" defaultChecked={s.announcement_on !== "off"} /> Show the announcement bar</label>
          <label>Announcement text<input name="announcement" maxLength={200} defaultValue={s.announcement} />
            <small>Leave empty for the standard text. Your own text shows in both English and Amharic.</small></label>
          <label>Contact email<input name="contact_email" type="email" maxLength={200} defaultValue={s.contact_email} /></label>
          <label>Contact phone and WhatsApp<input name="contact_phone" inputMode="tel" maxLength={20} placeholder="+251 911 000 000" defaultValue={s.contact_phone} />
            <small>Both appear on the Contact page. An empty box uses the value set in Vercel, if there is one.</small></label>
          <Submit>Save changes</Submit>
        </form>
      )}
    </>
  );
}
