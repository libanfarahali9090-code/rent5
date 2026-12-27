import { resetPassword } from "@/app/actions";
import AuthShell from "@/components/AuthShell";
import PasswordField from "@/components/PasswordField";
import Submit from "@/components/Submit";

export const metadata = { title: "New password" };
export default function Page() {
  return (
    <AuthShell title="Choose a new password" intro="Use a password you do not use elsewhere.">
      <form action={resetPassword} className="stack">
        <PasswordField isNew />
        <Submit className="btn wide">Save password</Submit>
      </form>

    </AuthShell>
  );
}
