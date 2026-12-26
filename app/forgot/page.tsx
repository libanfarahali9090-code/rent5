import Link from "next/link";
import { forgot } from "@/app/actions";
import AuthShell from "@/components/AuthShell";
import Submit from "@/components/Submit";

export const metadata = { title: "Reset password" };
export default function Page() {
  return (
    <AuthShell title="Reset your password" intro="Enter your email and we will send you a reset link.">
      <form action={forgot} className="stack">
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <Submit className="btn wide">Send reset link</Submit>
      </form>
      <p className="switch"><Link href="/login">Back to log in</Link></p>
    </AuthShell>
  );
}
