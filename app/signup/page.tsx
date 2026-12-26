import Link from "next/link";
import { signUp } from "@/app/actions";
import AuthShell from "@/components/AuthShell";
import PasswordField from "@/components/PasswordField";
import Submit from "@/components/Submit";

export const metadata = { title: "Create account" };
export default function Page() {
  return (
    <AuthShell title="Create your account" intro="It is free to search and to list a home.">
      <form action={signUp} className="stack">
        <label>Name<input name="name" autoComplete="name" maxLength={80} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <PasswordField isNew />
        <label><input type="checkbox" required /> I accept the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link></label>
        <Submit className="btn wide">Sign up</Submit>
      </form>
      <p className="switch">Already have an account? <Link href="/login">Log in</Link></p>
    </AuthShell>
  );
}
