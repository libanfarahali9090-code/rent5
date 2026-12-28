/** Shown when a table from the latest database script is missing */
export default function Setup({ show }: { show: unknown }) {
  return show ? <p className="box error" role="alert">This could not be loaded. If you have not run the latest database script (0006) in Supabase yet, run it and refresh.</p> : null;
}
