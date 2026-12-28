import { saveWebsite } from "@/app/actions-admin";
import PageHead from "@/components/PageHead";
import Setup from "@/components/Setup";
import Submit from "@/components/Submit";
import { requireAdmin } from "@/lib/admin";
import { DICT } from "@/lib/i18n";

export const metadata = { title: "Website management" };

export default async function Page() {
  const { db } = await requireAdmin();
  const found = await db.from("site_settings").select("key,value");
  const value = (k: string) => (found.data ?? []).find((r) => r.key === k)?.value ?? "";
  return (
    <>
      <PageHead title="Website management" group="Website" note="The announcement bar at the top of the site (shown on computers and tablets). Leave a box empty for the standard text." />
      <Setup show={found.error} />
      <form action={saveWebsite} className="box stack">
        <label>Announcement (English)<input name="announce_en" maxLength={160} defaultValue={value("announce_en")} placeholder={DICT.en.announce} /></label>
        <label>Announcement (Amharic)<input name="announce_am" maxLength={160} defaultValue={value("announce_am")} placeholder={DICT.am.announce} /></label>
        <Submit className="btn">Save</Submit>
      </form>
    </>
  );
}
