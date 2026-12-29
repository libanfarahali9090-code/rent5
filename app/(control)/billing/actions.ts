"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkout, paymentsReady } from "@/lib/chapa";
import { requireUser } from "@/lib/supabase-server";

const fail = (message: string): never => redirect(`/billing?error=${encodeURIComponent(message)}`);

export async function pay(f: FormData) {
  const { db, user } = await requireUser();
  if (!paymentsReady()) fail("Payments are not set up yet.");
  const { data, error } = await db.rpc("start_payment", { what: String(f.get("kind")), listing: Number(f.get("listing")) || null });
  if (error) fail(error.message);
  const { ref, birr } = (data as { ref: string; birr: number }[])[0];
  const me = await db.from("profiles").select("name").eq("id", user.id).single();
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || `https://${(await headers()).get("host")}`;
  let url = "";
  try {
    url = await checkout({ ref, amount: birr, email: user.email ?? "", name: me.data?.name ?? "", site });
  } catch (e) {
    fail(`Chapa: ${e instanceof Error ? e.message : "could not start the payment"}`);
  }
  redirect(url);
}
