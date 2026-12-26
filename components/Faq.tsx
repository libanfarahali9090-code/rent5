import type { Text } from "@/lib/i18n";

export default function Faq({ t }: { t: Text }) {
  return (
    <div className="faq">
      {[[t.q1, t.a1], [t.q2, t.a2], [t.q3, t.a3]].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </div>
  );
}
