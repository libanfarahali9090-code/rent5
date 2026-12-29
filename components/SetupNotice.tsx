/** Shown while the database is missing the tables these tools need */
export default function SetupNotice({ file = "0005_management.sql" }: { file?: string }) {
  return (
    <div className="box error" role="alert">
      <b>One database step is left.</b> In Supabase, open SQL Editor, paste the file <code>supabase/migrations/{file}</code> and press Run. Then reload this page.
    </div>
  );
}
