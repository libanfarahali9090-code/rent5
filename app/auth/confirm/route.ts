import { NextResponse, type NextRequest } from "next/server";
import { server } from "@/lib/supabase-server";

// Email links (sign-up confirmation and password reset) land here
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") === "/reset" ? "/reset" : "/dashboard";
  if (code) {
    const { error } = await (await server()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url));
  }
  return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent("That link is invalid or has expired."), url));
}
