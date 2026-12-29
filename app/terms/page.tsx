import Info from "@/components/Info";

export const metadata = { title: "Terms of use", alternates: { canonical: "/terms" } };
export default function Page() {
  return (
    <Info title="Terms of use">
      <p><b>Draft: have a lawyer review this and replace every [bracket] before launch.</b></p>
      <p>RentSpace, run by [company name], lets users publish property and contact each other. It is not a party to any rental contract. It charges only for its own services, such as featured listings and listing plans, and never collects rent or deposits.</p>
      <ul><li>Publish only property you have the right to rent, with accurate details.</li><li>Follow Ethiopian law, including rules on rent contracts and advance payments.</li><li>Never send money before seeing the property and checking the landlord.</li><li>We may hide listings or close accounts that break these terms.</li></ul>
      <p>[Liability, governing law, contact email]</p>
    </Info>
  );
}
