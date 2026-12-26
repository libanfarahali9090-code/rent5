import Link from "next/link";
import { signUp } from "@/app/actions";
import Submit from "@/components/Submit";

export const metadata = { title: "Create account" };
export default function Page() {
  return (
    <form action={signUp} className="box form">
      <h1>Create account</h1>
      <label>Name<input name="name" maxLength={80} required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
      <label><input type="checkbox" required /> I accept the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link></label>
      <Submit>Sign up</Submit>
      
    </form>
  );
}
