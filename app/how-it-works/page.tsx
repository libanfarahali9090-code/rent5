import Link from "next/link";
import Info from "@/components/Info";

export const metadata = { title: "How RentSpace works", alternates: { canonical: "/how-it-works" } };
export default function Page() {
  return (
    <Info title="How RentSpace works">
      <h2>If you are looking</h2>
      <ol><li>Search by city, type and rent.</li><li>Open a property and check the photos, amenities and map.</li><li>Register and message the landlord.</li><li>See the home in person.</li><li>Agree the terms in a written contract.</li></ol>
      <h2>If you are renting out</h2>
      <ol><li>Register.</li><li>Choose <Link href="/listings/new">List your property</Link> and add photos, rent in birr and location.</li><li>Answer messages from your dashboard.</li></ol>
    </Info>
  );
}
