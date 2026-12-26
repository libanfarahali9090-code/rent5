import Info from "@/components/Info";

export const metadata = { title: "Contact us", alternates: { canonical: "/contact" } };
export default function Page() {
  return (
    <Info title="Contact us">
      {process.env.NEXT_PUBLIC_CONTACT_EMAIL
        ? <p>Email <a href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL}`}>{process.env.NEXT_PUBLIC_CONTACT_EMAIL}</a>.</p>
        : <p>A contact address has not been set up yet.</p>}
      <p>To report a listing, open it and choose “Report listing”.</p>
    </Info>
  );
}
