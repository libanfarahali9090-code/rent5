import Info from "@/components/Info";

export const metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };
export default function Page() {
  return (
    <Info title="Privacy policy">
      <p><b>Draft: have a lawyer review this and replace every [bracket] before launch.</b></p>
      <p>[Company name, address, contact email] is responsible for your data.</p>
      <h2>What we collect</h2><p>Name, email, listings, photos, messages, saved properties and reports.</p>
      <h2>Why</h2><p>To run your account and connect people looking for property with landlords [legal basis].</p>
      <h2>Who processes it</h2><p>Supabase (database, login, photos) and Vercel (hosting), which store data outside Ethiopia [transfer basis], and [email provider]. Map images come from OpenStreetMap, which sees your IP address.</p>
      <h2>Your rights</h2><p>Contact us to access, correct or delete your data. Ethiopia’s Personal Data Protection Proclamation No. 1321/2024 applies [complaints authority]. Retention: [period].</p>
    </Info>
  );
}
