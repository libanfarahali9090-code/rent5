import { forgot } from "@/app/actions";
import Submit from "@/components/Submit";

export const metadata = { title: "Reset password" };
export default function Page() {
  return (
    <form action={forgot} className="box form">
      <h1>Reset password</h1>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <Submit>Send reset link</Submit>
      
    </form>
  );
}
