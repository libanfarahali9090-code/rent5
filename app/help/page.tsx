import Link from "next/link";
import Info from "@/components/Info";

export const metadata = { title: "Help", alternates: { canonical: "/help" } };
export default function Page() {
  return (
    <Info title="Help">
      <ul>
        <li><Link href="/forgot">I forgot my password</Link></li>
        <li><Link href="/how-it-works">How renting through RentSpace works</Link></li>
        <li><Link href="/faq">Frequently asked questions</Link></li>
        <li><Link href="/safety">Staying safe</Link></li>
        <li><Link href="/contact">Contact us</Link></li>
      </ul>
    </Info>
  );
}
