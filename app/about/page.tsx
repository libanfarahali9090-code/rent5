import Info from "@/components/Info";

export const metadata = { title: "About RentSpace", alternates: { canonical: "/about" } };
export default function Page() {
  return (
    <Info title="About RentSpace">
      <p>RentSpace connects property owners with people looking for somewhere to live or work in Ethiopia.</p>
      <p>You can search rooms, apartments, houses, shared rooms, studios and commercial space, message the landlord, and list your own property for free.</p>
      <p>The service is new. Online booking, payments and identity verification are not available yet.</p>
    </Info>
  );
}
