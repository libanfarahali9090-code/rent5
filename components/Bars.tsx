export default function Bars({ title, data }: { title: string; data: [string, number][] }) {
  const max = Math.max(1, ...data.map(([, n]) => n));
  return (
    <section className="box">
      <h2>{title}</h2>
      {data.length === 0 ? <p className="m">No data yet.</p> : (
        <ul className="bars">{data.map(([k, n]) => <li key={k}><span>{k}</span><span className="track"><span style={{ width: `${(n / max) * 100}%` }} /></span><b>{n}</b></li>)}</ul>
      )}
    </section>
  );
}
