import Threads from "@/components/Threads";
import { requireUser } from "@/lib/supabase-server";

export const metadata = { title: "Messages" };
export default async function Page() {
  await requireUser();
  return (
    <>
      <h1>Messages</h1>
      <div className="inbox">
        <Threads />
        <div className="box pick">Choose a conversation to read it here.</div>
      </div>
    </>
  );
}
