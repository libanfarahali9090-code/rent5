/** Layout for text pages */
export default function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return <article className="box info"><h1>{title}</h1>{children}</article>;
}
