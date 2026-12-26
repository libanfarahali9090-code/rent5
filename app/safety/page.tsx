import Info from "@/components/Info";

export const metadata = { title: "Stay safe", alternates: { canonical: "/safety" } };
export default function Page() {
  return (
    <Info title="Stay safe">
      <ul>
        <li>See the property in person before paying anything.</li>
        <li>Ask for the landlord’s ID and proof that they may rent out the property.</li>
        <li>Put the agreement in writing and keep a copy.</li>
        <li>Pay through a bank or another traceable method and keep receipts.</li>
        <li>Be careful with prices far below similar homes, and with pressure to pay quickly.</li>
        <li>Report suspicious listings.</li>
      </ul>
    </Info>
  );
}
