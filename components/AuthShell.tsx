/** Shared layout for the log in, sign up and password pages */
export default function AuthShell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="art">
        <p>Find your space.<br />Feel at home.</p>
        <span>Rooms, apartments and houses across Ethiopia.</span>
      </div>
      <div className="pane">
        <h1>{title}</h1>
        <p className="m">{intro}</p>
        {children}
      </div>
    </div>
  );
}
