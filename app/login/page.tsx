import Link from "next/link";
import { logIn } from "@/app/actions";
import Submit from "@/components/Submit";

export const metadata = { title: "Log in" };
export default function Page() {
  return (
    <form action={logIn} className="box form">
      <h1>Log in</h1>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" minLength={8} autoComplete="current-password" required /></label>
      <Submit>Log in</Submit>
      <p><Link href="/forgot">Forgot password?</Link></p>
    </form>
  );
}
