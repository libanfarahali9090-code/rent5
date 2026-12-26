import { resetPassword } from "@/app/actions";
import Submit from "@/components/Submit";

export const metadata = { title: "New password" };
export default function Page() {
  return (
    <form action={resetPassword} className="box form">
      <h1>New password</h1>
      <label>Password<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
      <Submit>Save</Submit>
      
    </form>
  );
}
