import { House } from "lucide-react";

/** Layout for text pages: a navy heading band, then the text */
export default function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="infopage">
      <header className="band"><i aria-hidden="true"><House /></i><h1>{title}</h1></header>
      <div className="box info">{children}</div>
    </article>
  );
}
