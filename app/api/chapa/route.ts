import { confirm } from "@/lib/chapa";

// Chapa calls this after a payment. The reference is only a hint: confirm() checks it with Chapa.
async function handle(request: Request) {
  const query = new URL(request.url).searchParams;
  const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
  const ref = String(query.get("trx_ref") ?? query.get("tx_ref") ?? body.tx_ref ?? body.trx_ref ?? "");
  try {
    await confirm(ref);
  } catch {
    return new Response("Try again", { status: 500 });
  }
  return new Response("ok");
}
export { handle as GET, handle as POST };
