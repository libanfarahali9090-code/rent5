import Info from "@/components/Info";

export const metadata = { title: "Rental guidelines", alternates: { canonical: "/rental-guidelines" } };
export default function Page() {
  return (
    <Info title="Rental guidelines">
      <p>This is general information, not legal advice.</p>
      <p>Residential renting in Ethiopian cities is regulated, including by Proclamation No. 1320/2024. Among other things it concerns written and registered contracts, the length of a lease, advance payments and rent increases.</p>
      <p>Before signing, check the current rules with your city’s rent regulator or a lawyer.</p>
      <h2>Listing rules</h2>
      <ul><li>List only property you have the right to rent out.</li><li>Use real photos and the true monthly rent.</li><li>Do not discriminate unlawfully.</li></ul>
    </Info>
  );
}
