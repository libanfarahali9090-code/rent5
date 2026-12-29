import { revalidatePath } from "next/cache";
import { service } from "@/lib/supabase-admin";

const API = "https://api.chapa.co/v1/transaction";
export const paymentsReady = () => !!(process.env.CHAPA_SECRET_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const REF = /^rs-[a-f0-9]{32}$/;

const call = async (path: string, body?: object) => {
  const res = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
};

/** Returns the Chapa page to send the payer to */
export async function checkout(p: { ref: string; amount: number; email: string; name: string; site: string }) {
  const out = await call("initialize", {
    amount: String(p.amount), currency: "ETB", tx_ref: p.ref, email: p.email, first_name: p.name.slice(0, 50) || "Member",
    callback_url: `${p.site}/api/chapa`, return_url: `${p.site}/billing?ref=${p.ref}`,
    customization: { title: "RentSpace" },
  });
  const url = out?.data?.checkout_url;
  if (typeof url !== "string" || !url.startsWith("https://")) throw new Error(typeof out?.message === "string" ? out.message : "Chapa did not accept the request");
  return url;
}

/** Asks Chapa itself whether the money arrived. Nothing sent by a browser is trusted. */
export async function confirm(ref: string, refresh = true) {
  if (!paymentsReady() || !REF.test(ref)) return false;
  const out = await call(`verify/${ref}`);
  if (out?.status !== "success" || out.data?.status !== "success" || out.data.tx_ref !== ref) return false;
  const { data, error } = await service().rpc("complete_payment", { ref, paid: Number(out.data.amount), currency: out.data.currency });
  if (error) throw new Error(error.message);
  if (data === true && refresh) revalidatePath("/", "layout");
  return data === true;
}
