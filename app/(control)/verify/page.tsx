import Setup from "@/components/Setup";
import VerifyUpload from "@/components/VerifyUpload";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "Verify identity" };

export default async function Page() {
  const { db, user } = await requireUser();
  const found = await db.from("verifications").select("status,note").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1);
  const last = found.data?.[0];
  return (
    <>
      <h1>Verify your identity</h1>
      <p className="m">Verified landlords get a badge on their listings. Your document is private and is deleted once it has been checked.</p>
      <Setup show={found.error} />
      {last?.status === "approved" && <p className="box">Your identity is verified.</p>}
      {last?.status === "pending" && <p className="box">We have your document and will check it.</p>}
      {last?.status === "rejected" && <p className="box error">Not approved: {last.note}. You can send another photo.</p>}
      {!found.error && (!last || last.status === "rejected") && <VerifyUpload userId={user.id} />}
    </>
  );
}
