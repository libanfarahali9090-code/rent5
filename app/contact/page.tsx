import { CircleHelp, Flag, Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { contactEmail, contactPhone, settings } from "@/lib/settings";
import { CATEGORIES } from "@/lib/types";

export const metadata = { title: "Contact us", alternates: { canonical: "/contact" } };

export default async function Page() {
  // Set in Admin > Website settings. A phone number also shows call and WhatsApp.
  const site = await settings();
  const email = contactEmail(site), phone = contactPhone(site);
  return (
    <div className="contact">
      <div className="intro">
        <h1>How can we help?</h1>
        <p>For questions about a home, message its landlord from the listing page. For questions about RentSpace, use the options here.</p>
      </div>
      <div className="ways">
        {phone && <a href={`tel:${phone}`}><Phone /><b>Call us</b><span className="m">{phone}</span></a>}
        {phone && <a href={`https://wa.me/${phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><MessageCircle /><b>WhatsApp</b><span className="m">Send us a message</span></a>}
        {email && <a href={`mailto:${email}`}><Mail /><b>Email</b><span className="m">{email}</span></a>}
        <Link href="/messages"><MessageCircle /><b>Messages</b><span className="m">Your chats with landlords</span></Link>
        <Link href="/help"><CircleHelp /><b>Help</b><span className="m">Using RentSpace</span></Link>
        <Link href="/safety"><ShieldCheck /><b>Safety</b><span className="m">Before you pay anyone</span></Link>
        <Link href="/properties"><Flag /><b>Report a listing</b><span className="m">Open it and choose “Report listing”</span></Link>
      </div>
      <h2>What are you looking for?</h2>
      <nav className="chipbar" aria-label="Property types">
        {CATEGORIES.map((c) => <Link key={c.slug} href={`/${c.slug}`}>{c.type}</Link>)}
      </nav>
      {email && (
        <div className="helpcard">
          <h2>Looking for something specific?</h2>
          <p>Tell us the city, neighbourhood and monthly budget you have in mind.</p>
          <a className="btn gold" href={`mailto:${email}?subject=${encodeURIComponent("Help finding a home")}&body=${encodeURIComponent("City:\nNeighbourhood:\nMonthly budget (ETB):\nBedrooms:\n")}`}>Write to us</a>
        </div>
      )}
    </div>
  );
}
