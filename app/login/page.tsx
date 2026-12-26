import Link from "next/link";
import { logIn } from "@/app/actions";
import AuthShell from "@/components/AuthShell";
import PasswordField from "@/components/PasswordField";
import Submit from "@/components/Submit";

export const metadata = { title: "Log in" };
export default function Page() {
  return (
    <AuthShell title="Welcome back" intro="Log in to see your bookings, messages and saved homes.">
      <form action={logIn} className="stack">
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <PasswordField />
        <p className="right"><Link href="/forgot">Forgot password?</Link></p>
        <Submit className="btn wide">Log in</Submit>
      </form>
      <p className="switch">New to RentSpace? <Link href="/signup">Create an account</Link></p>
    </AuthShell>
  );
}
