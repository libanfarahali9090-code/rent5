/** Shown while the database is missing the tables these tools need */
export default function SetupNotice() {
  return (
    <div className="box error" role="alert">
      <b>One database step is left.</b> In Supabase, open SQL Editor, paste the file <code>supabase/migrations/0005_management.sql</code> and press Run. Then reload this page.
    </div>
  );
}
