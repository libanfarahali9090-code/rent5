import { ArrowRight, BedDouble, Building2, Flag, Home as HomeIcon, MapPin, MessageCircle, Search, ShieldCheck, Sofa, Store, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import Cards from "@/components/Cards";
import Faq from "@/components/Faq";
import Switcher from "@/components/prototype/Switcher";
import { NAMES, VariantA, VariantB, VariantC } from "@/components/prototype/Variants";
import Towns from "@/components/Towns";
import { typeLabel } from "@/lib/i18n";
import { getText } from "@/lib/locale";
import { server } from "@/lib/supabase-server";
import { CATEGORIES, CITIES, TYPES, type Listing } from "@/lib/types";

const ICONS = { Room: BedDouble, Apartment: Building2, House: HomeIcon, "Shared room": Users, Studio: Sofa, Commercial: Store };

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  // Old search links pointed at the home page
  const s = await searchParams;
  if (s.q || s.type || s.city) redirect(`/properties?${new URLSearchParams(s)}`);

  const { t, locale } = await getText();
  const db = await server();
  const open = () => db.from("listings").select("*").eq("published", true).eq("blocked", false);
  const [recent, cityRows, picks] = await Promise.all([
    open().order("created_at", { ascending: false }).limit(6),
    db.from("listings").select("city,type").eq("published", true).eq("blocked", false).limit(1000),
    // Chosen by an administrator; empty until migration 0005 has been run
    db.from("featured").select("listing_id").order("created_at", { ascending: false }).limit(6),
  ]);
  if (recent.error) throw new Error(recent.error.message);
  const found = (cityRows.data ?? []) as { city: string; type: string }[];
  const ids = (picks.data ?? []).map((p) => p.listing_id);
  const featured = ids.length ? ((await open().in("id", ids)).data ?? []) as Listing[] : [];

  // PROTOTYPE: design choices are offered on preview copies only, never on the live site
  const preview = process.env.VERCEL_ENV !== "production";
  const variant = preview && s.variant in NAMES ? s.variant : "now";
  const switcher = preview && <Switcher current={variant} names={NAMES} />;
  if (variant !== "now") {
    const homes = [...featured, ...((recent.data ?? []) as Listing[]).filter((l) => !featured.some((f) => f.id === l.id))];
    const View = { A: VariantA, B: VariantB, C: VariantC }[variant as keyof typeof NAMES];
    return <><View t={t} locale={locale} homes={homes} found={found} />{switcher}</>;
  }

  return (
    <div className="homepage">
      {switcher}
      {/* Photo-only banner; the heading stays for screen readers and search engines */}
      <section className="hx"><h1 className="sr">{t.heroTitle}</h1></section>
      <form id="search" action="/properties" className="search hx-search">
        <label><MapPin /><span>{t.city}<select name="city" defaultValue=""><option value="">{t.allCities}</option>{CITIES.map((c) => <option key={c.slug} value={c.name}>{locale === "am" ? c.am : c.name}</option>)}</select></span></label>
        <label><Building2 /><span>{t.category}<select name="type" defaultValue=""><option value="">{t.allTypes}</option>{TYPES.map((v) => <option key={v} value={v}>{typeLabel(t, v)}</option>)}</select></span></label>
        <label><Wallet /><span>{t.maxRent}<input name="max" type="number" min="1" placeholder="ETB" /></span></label>
        <button className="btn cta"><Search /> {t.search}</button>
      </form>

      <h2>{t.categories}</h2>
      <nav className="cats" aria-label={t.categories}>
        {CATEGORIES.map((c) => {
          const Icon = ICONS[c.type];
          const n = found.filter((r) => r.type === c.type).length;
          return <Link key={c.slug} href={`/${c.slug}`}><i><Icon /></i>{typeLabel(t, c.type)}{n > 0 && <small>{n}</small>}</Link>;
        })}
      </nav>

      {featured.length > 0 && <><h2>{t.featured}</h2><Cards className="latest" items={featured} empty={null} /></>}

      <div className="row"><h2>{t.recent}</h2><Link href="/properties">{t.viewAll}</Link></div>
      <Cards className="latest" items={(recent.data ?? []) as Listing[]} empty={<Link href="/listings/new">{t.noHomes}</Link>} />

      <h2>{t.cities}</h2>
      <Towns found={found.map((r) => r.city)} t={t} locale={locale} />

      <h2>{t.how}</h2>
      <ol className="flow">
        {([[Search, t.how1, t.how1t], [MessageCircle, t.how2, t.how2t], [HomeIcon, t.how3, t.how3t]] as const).map(([Icon, title, body]) => (
          <li key={title}><i><Icon /></i><div><h3>{title}</h3><p>{body}</p></div></li>
        ))}
      </ol>

      <h2>{t.why}</h2>
      <ul className="why">
        {([[Wallet, t.why1, t.why1t], [ShieldCheck, t.why2, t.why2t], [Flag, t.why3, t.why3t]] as const).map(([Icon, title, body]) => (
          <li key={title}><i><Icon /></i><div><h3>{title}</h3><p>{body}</p></div></li>
        ))}
      </ul>

      <section className="promo">
        <div><h2>{t.ctaTitle}</h2><p>{t.ctaText}</p></div>
        <Link className="btn" href="/listings/new">{t.list} <ArrowRight /></Link>
      </section>

      <h2>{t.faq}</h2>
      <Faq t={t} />
    </div>
  );
}
