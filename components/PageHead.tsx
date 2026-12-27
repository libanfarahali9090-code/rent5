import Link from "next/link";

export default function PageHead({ title, group, note, children }: { title: string; group?: string; note?: string; children?: React.ReactNode }) {
  return (
    <header className="ahead">
      <div>
        <nav className="acrumbs" aria-label="Breadcrumb"><Link href="/admin">Admin</Link>{group && group !== title && <span>{group}</span>}<span aria-current="page">{title}</span></nav>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {children && <div className="aactions">{children}</div>}
    </header>
  );
}
